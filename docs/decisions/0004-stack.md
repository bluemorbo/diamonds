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

### Browsers

- The game supports these versions and later: Chrome and Edge 114 (May 2023), Safari 17 on Mac, iPhone and iPad (September 2023), and Firefox 125 (April 2024).
- The menu sets this limit, because it uses the browser's built-in pop-ups. Everything else we use, including WebP images, works in older versions than these.
- Older browsers aren't tested, and get no fallbacks or extra code. That keeps the download small.
- Before using a newer browser feature, check that these versions support it.

### Code

- TypeScript in strict mode, with type errors failing the build.
- The game engine (rules and bots) is plain TypeScript with no dependencies and no knowledge of the UI.
- Randomness is passed into the engine as a seed. Each use returns a value and the next seed, so shuffles and bot choices are repeatable in tests.
- Vite to build the static files.
- Plain CSS, with no CSS framework and system fonts only.

### Readability

- Code is written to be understood on a first read. Clear beats short.
- No inline `if` statements. The body always goes in braces on its own lines, even for a single `return`.
- No ternaries (`a ? b : c`). Use an `if` block with an early return, or a small named function.
- Give conditions and intermediate steps a name instead of packing them into one expression.

### Functional style

- Data is never mutated. A move takes a game state and returns a new one, leaving the old one untouched.
- All data types are `readonly`, including arrays and nested values, so the compiler rejects most mutations.
- Use `const`, never `let` or `var`. Use `map`, `filter`, `reduce` and `toSorted` instead of loops that build up a result, `push` or `sort`.
- Use plain functions and data, not classes. The exception is where a library requires a class.
- The engine is made only of pure functions: the same input always gives the same output, with no side effects.
- Side effects (drawing the screen, timers, saving, choosing the first seed) stay in a thin layer at the edge of the UI.
- Where a browser or library API can only work by mutation, it is wrapped in one small function so it can't spread.

### Strictness

- The compiler's strictest practical settings are on. Code is fixed to satisfy them, never the other way round.
- No `any`, no non-null assertions (`!`), no `@ts-ignore`, and no type assertions (`as`), apart from `as const`.
- Invalid states should be impossible to write down. For example, a suit is one of four named values, not any string.
- Every case of a union is handled, so adding a new one fails the type check until it is dealt with.
- Expected failures, such as an illegal move or a damaged save, are returned as typed results that the caller has to handle.
- Broken assumptions, which mean there is a bug, throw an error with a clear message. Errors are never silently swallowed.
- Anything from outside the code, such as a saved game, is treated as `unknown` and checked before use.
- Settings are kept even when the rest of a save is damaged or from an older version of the game, and after a crash.
- If the UI does crash, the player sees a message and a way to start a new game, not a blank page.

### Enforcement

- `npm run check` runs the type check, linter, tests and build, and fails on any error or warning.
- Oxlint is the linter, because typescript-eslint doesn't support TypeScript 7 yet. Rules it doesn't include, such as banning `let`, loops, classes, reassignment and `if` bodies on one line, are in `scripts/lint-functional.ts`.
- Turning off a lint rule needs a comment giving the reason, and only for the line concerned.

### Tests

- Vitest for the engine, including full bot-only games that check the rules always hold.
- Testing Library for UI components, testing what the player sees and does.
- Effort goes where mistakes would hurt most: the rules, the bots, playing a card, knocking, keyboard control and saving. There is no coverage target, and no tests for states that can't happen.
- Playwright for complete games and anything else that needs a real browser, such as layout, sound, saving and colour contrast. It uses Chrome at desktop and phone sizes, Firefox, and Safari's engine as an iPhone.
- Playwright will also compare screenshots, to catch accidental changes to the look. These will be added once the cards' movement is finished.
- None of these are included in the download.

### Lighthouse

- The target is 100 in all four Lighthouse scores: performance, accessibility, best practices and search engines (SEO). It applies to both the mobile and desktop settings.
- It is checked by hand on the live site, after publishing a change that could affect a score. Examples are changes to what is downloaded, the HTML pages, colours, or the files in `public/`.
- Run each setting a few times, because the performance score varies between runs.
- If a score is below 100 in most runs, find out why and fix it, or write down here why not.
- It isn't part of `npm run check` or the checks on GitHub, because of that variation and to avoid another dependency.

### Keeping it small

- Cards are drawn with HTML and CSS, using four small SVG suit shapes that are reused, instead of 52 separate images.
- The illustrated Jacks, Queens and Kings (see [0005](0005-visual-design.md)) are separate files, only requested on screens large enough to show them well: desktops, and tablets held upright. Phones never download them. The twelve come to about 64 KB, against about 34 KB for everything else.
- Shadows, gradients and card edges are CSS. The felt and wood are small repeating textures, not full-size photos.

## Options considered

- **React:** the most examples and help available, but its runtime is many times the size of Preact's.
- **Svelte:** also small, with good built-in animation, but its component files need their own type checker and tooling alongside TypeScript's.
- **No framework:** the smallest download, but we would write and test our own code for keeping the screen in step with the game.
