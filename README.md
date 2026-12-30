# Diamonds

![The Diamonds logo above three playing cards and the three robots you play against](public/share.jpg)

Diamonds is a quick card game for one. You and three robots are each dealt 13 cards, and the first to play them all wins.

**[Play it now](https://diamonds-76x.pages.dev)**

It runs in your browser, on a phone or a computer. There's nothing to install, no account and no adverts.

## How to play

1. **Start with the 7 of Diamonds.** Whoever holds it goes first.
2. **Build each suit out from its 7.** On your turn, play a 7, or the next card at either end of a suit: down to the Ace, or up to the King.
3. **If you can play, you must.** If you get stuck, you'll be offered a hint. If you'd like help on every turn, turn on "Show hints".
4. **Nothing to play? Knock.** Your turn passes to the next player.
5. **Empty your hand first to win.**

The trick is in what you hold back. Keep hold of a 6 or an 8, and everyone waiting on that suit has to wait for you.

You can play with a mouse, by touch, or with the arrow keys and Enter.

## Who you're up against

- **Rusty** is an old TV that plays whatever it likes. Good company.
- **Cog** thinks about its own hand, and plays the cards that help it later.
- **Vector** does that too, while working out how to make life harder for you.

None of them cheat. They only know what you could see from their seat.

## Run it on your computer

You'll need [Node](https://nodejs.org) 24 or later.

```sh
npm install
npm run dev
```

Then open the address it prints.

## Make changes

Run `npm run check` before you finish. It checks the types and code style, runs the tests, and builds the game. If you've changed how something looks or behaves on screen, run `npm run test:e2e` too, which plays the game in real browsers.

- [AGENTS.md](AGENTS.md) lists every command and explains where things are.
- [docs/decisions](docs/decisions) explains why the game works the way it does, from how the robots think to how the felt is drawn.

## Put it online

`npm run build` makes a `dist` folder that any static web host can serve. Set the address in [.env](.env) first, so that links to the game show a picture when they're shared.

We aim for 100 in every Lighthouse score, on mobile and desktop. [0004](docs/decisions/0004-stack.md#lighthouse) explains how we check.

We use [Cloudflare Pages](https://pages.cloudflare.com), which publishes the game whenever `main` is pushed to GitHub. Its settings are:

- Build command: `npm run check`, so that nothing is published if the types, lint or unit tests fail
- Output folder: `dist`

Cloudflare shows `404.html` for any address that doesn't exist. That page expects the game to be at the top of the site, not in a folder.

The browser tests run separately, in [GitHub Actions](.github/workflows/checks.yml). They report problems, but don't stop the game being published.

## Thanks

The Jacks, Queens and Kings are by [Adrian Kennard](https://www.me.uk/cards/), who generously put them in the public domain.

The lettering in the logo is from [Limelight](https://fonts.google.com/specimen/Limelight) by Sorkin Type, used under the SIL Open Font License.

## Licence

The code is under the [MIT licence](LICENSE). The card pictures are in the public domain.
