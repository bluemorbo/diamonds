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

## Ones to discuss

Smaller ideas that have come up. We haven't talked them through, so some may not be worth doing.

- **Home screen:** an icon and full-screen mode when the game is added to a phone's home screen. It would need to keep clear of the notch.
- **Playing offline:** let the game open without an internet connection.
- **Larger text:** respect a bigger text size set in the browser.
- **No JavaScript:** show a message, instead of an empty page, when JavaScript is turned off.
- **Keyboard shortcuts:** ignore arrow keys pressed with Ctrl, Alt or Cmd, so that the browser's own shortcuts still work.
- **Editor settings:** remove the `.idea/` folder from the repository.
- **Comparing screenshots:** [0004](decisions/0004-stack.md) says that Playwright will do this, to catch accidental changes to the look, but it was never built. Build it, or remove it from 0004.
