# Diamonds

A browser-based card game that takes the concept of Solitaire and adds a competitive element for four players.

All code must follow the readability, functional style and strictness rules in [docs/decisions/0004-stack.md](docs/decisions/0004-stack.md). In particular, prefer readable code over short code: no inline `if` statements and no ternaries.

Aim for 100 in all four [Lighthouse](https://developer.chrome.com/docs/lighthouse/overview) scores (performance, accessibility, best practices and SEO), on both mobile and desktop. See [docs/decisions/0004-stack.md](docs/decisions/0004-stack.md#lighthouse) for when and how to check.

## How I like to work

This section isn't specific to this project, so it can be copied to others.

### Deciding

- Settle the important decisions before building, and write them down in `docs/decisions/`. Update them when a decision changes.
- When something is unclear, interview me: one question at a time, with suggested answers and your recommendation. Don't ask about things you can check yourself or that have an obvious answer.
- Keep things simple. Tell me if you think an idea of mine is a mistake, and suggest an alternative.
- If I ask a question, answer it. Don't take it as a request to change anything.
- Put ideas for later in `docs/future-work.md`, and don't start on them unless I ask.

### Building

- Work in this order: update the decisions, write failing tests, then write the code that makes them pass.
- Focus tests on important behaviour, not on a coverage number. When you fix a bug, add a test that would have caught it.
- Prefer readable code over short code, with strict types and proper error handling. Where a rule matters, enforce it with the linter.
- Justify every new dependency and download. Smaller is better.
- Interfaces should look polished, work on phones and desktops, and be accessible.

### Reviewing

- Build in stages I can review. Finish the stage we agreed on, then stop.
- Before you call something finished, run every check. For changes to how it looks, also check screenshots at several screen sizes.
- Leave changes uncommitted for me to review. Commit or push only when I ask, and treat that as permission for that one time.
- Keep reports short and in plain English: what changed, what I should look at, and anything that failed or wasn't checked.
- If another session is working in the same folder, don't touch its changes or stop its programs. Test in a separate copy or git worktree.

## Commands

Run `npm install` first. Requires Node 24 or later.

- `npm run check`: type check, lint, unit tests, build and size report. Run this before calling any work finished.
- `npm run test:e2e`: builds the game, then runs the Playwright browser tests in Chrome (desktop and phone), Firefox and Safari's engine (iPhone). Not part of `check`, so run it after UI changes. If a browser is missing, run `npx playwright install chromium firefox webkit`. The tests use port 4180, so they can run alongside `npm run preview`.
- `npm run dev`: starts the game locally and reloads on changes.
- `npm test`: runs the unit tests once. Use `npm run test:watch` to rerun them on changes.
- `npm run typecheck`: runs the TypeScript compiler without building.
- `npm run lint`: runs Oxlint, including our own rules in `scripts/lint-functional.ts`.
- `npm run build`: builds the static site into `dist/`.
- `npm run size`: reports the compressed size of `dist/`. Needs a build first.
- `npm run preview`: serves the built site from `dist/`.

## Where things are

- `docs/decisions/`: the game's rules, bots, UI, stack and visual design. Read the relevant one before changing behaviour.
- `docs/future-work.md`: ideas that haven't been decided or built. Don't start on one unless asked.
- `src/`: the game's code. No tests go here.
  - `src/engine/`: the rules and the bots.
  - `src/session/`: which screen the player is on, turns, pauses and wording. Like the engine, it is pure functions and knows nothing about the UI.
  - `src/ui/`: the screens, timers and keyboard focus.
  - `src/main.tsx`: starts the game and connects it to the browser. Sound is in `src/knockSound.ts`, saving is in `src/savedSession.ts` and `src/savedTally.ts`, and downloading the illustrated cards is in `src/courtArt.ts`.
  - `src/notFound.tsx`: starts the page for addresses that don't exist. Its HTML is `404.html`, beside `index.html`.
  - `src/courts/`: the pictures for the Jacks, Queens and Kings. `src/styles.css` places them.

  If you change the shape of a session, update the checks in `src/session/save.ts`. If older saves would no longer work, increase `SAVE_VERSION` there too. That ends everyone's current game, but keeps their settings.
- `tests/`: unit tests, named `*.test.ts` or `*.test.tsx`, in the same folder structure as `src/`. For example, `tests/engine/game.test.ts` tests `src/engine/game.ts`.
- `tests/e2e/`: browser tests, named `*.spec.ts`.
- `public/`: files copied into the site as they are, such as the tab icons, the picture for shared links and `robots.txt`.
- `.env`: the site's address, used in shared links. It has no secrets, and is committed.
- `scripts/`: development scripts.
- `.github/workflows/checks.yml`: runs `check` and the browser tests on every push to `main` and every pull request.