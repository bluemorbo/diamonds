# Future work

Ideas we like but haven't built. Some details are already decided, but each idea still needs a decision document, or a change to an existing one, before work starts. Ideas about the look are in [0005](decisions/0005-visual-design.md).

## Counting visits

To find out whether the game gets much use, without a consent banner or anything else that gets in the way of playing.

- Use Cloudflare Web Analytics. It is free, and Cloudflare says it stores nothing on the player's device.
- Add a "Count my visits" switch to Settings, on by default, with an "i" that explains it in a sentence.
- Explain what is counted in a short privacy note, linked from Settings.
- Load the script from our own code, not with Cloudflare's one-click option, so that turning the switch off really does stop it.

Before building it:

- Check the current rules. As we understood them in December 2026, the UK allows simple statistics without consent if people are told and can say no, but the EU has no such exception.
- Check Cloudflare's terms, in case it uses the data for its own purposes, and whether visitors from the EU are still left out by default.
- Find room for a fifth switch on small phones.

It would show visits, countries, devices and where people came from. It would not show how many games are played or finished.

## Wins and losses

To give players a reason to come back, by showing how they have done over time, as Wordle does.

- Count games won and lost.
- If playing on is built, also count how often the player came first, second, third and fourth, as a small bar chart like Wordle's. Only first place is a win.
- A player who doesn't play on has no finishing place. Decided: count those games as losses in a row of their own, called "Didn't play on", so that the chart still adds up to every finished game. Don't guess a place for them, because they didn't earn it.
- Show them on the results screen.
- A button there clears them, after asking the player to confirm.
- Leaving a game partway through doesn't count as a loss. Nobody is competing with anyone else.
- Hints make no difference: a win with hints is still a win.
- Keep them in the player's own browser. There are no accounts, so they would not follow a player to another device.

Left out:

- Winning streaks, because the deal decides so much that they are largely out of the player's control.
- Which bot wins most often, for now.

This would change [0002](decisions/0002-game-rules.md), which says that no results carry over between games.

The record should be saved separately from the game, so that a crash, a damaged save or a new version of the game never wipes it.

## Second, third and fourth place

To show who came second, third and fourth, not only who won.

When the player wins:

- Their win is celebrated straight away, as it is now.
- The rest of the game is worked out behind the scenes, with nothing to watch or wait for. The bots follow the same rules and make their own choices, and players who have finished are skipped.
- The results show the finishing order in place of the cards each bot had left.

When a bot wins:

- The results appear as they do now, with a "Play on" button beside "New game". Playing on is a choice, so nobody has to finish a game they have lost.
- If the player plays on, the game carries on from the same table, without the bot that won. If another bot finishes, the game carries on without stopping again.
- Once the player finishes, any places left are worked out behind the scenes. If they are the last one holding cards, they are fourth and the game ends.
- The results then say where the player came, such as "You came second". Confetti is still only for a win.
- For the player's record, see [Wins and losses](#wins-and-losses).

The behind-the-scenes part is useful alone, so it can be built first.

This would change [0002](decisions/0002-game-rules.md), which says that the game ends as soon as someone wins and the other players are not ranked. Games that were already saved must still open.

## Ones to discuss

Smaller ideas that have come up. We haven't talked them through, so some may not be worth doing.

- **Home screen:** an icon and full-screen mode when the game is added to a phone's home screen. It would need to keep clear of the notch.
- **Playing offline:** let the game open without an internet connection.
- **Larger text:** respect a bigger text size set in the browser.
- **No JavaScript:** show a message, instead of an empty page, when JavaScript is turned off.
- **Keyboard shortcuts:** ignore arrow keys pressed with Ctrl, Alt or Cmd, so that the browser's own shortcuts still work.
- **Editor settings:** remove the `.idea/` folder from the repository.
- **Comparing screenshots:** [0004](decisions/0004-stack.md) says that Playwright will do this, to catch accidental changes to the look, but it was never built. Build it, or remove it from 0004.
