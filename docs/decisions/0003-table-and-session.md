# 0003: Table and session

- Date: 29 December 2026
- Decided by: Chris

## Context

The game rules are in [0002](0002-game-rules.md) and the bots are described in [0001](0001-bots.md). This covers what the human player sees and does, and what happens to a game in progress.

## Decision

### Devices and hosting

- The game works on mobile as well as desktop. The layout is designed for phones first.
- It fits without scrolling on phones either way up, foldable phones, tablets and short desktop windows. The sizes we test are in `tests/e2e/layout.spec.ts`. Smaller screens, such as the cover of a flip phone, may need to scroll.
- It is hosted as a static website, so people can play it anywhere. There is no game server.

### Seating

- Clockwise from the human: Rusty, Cog, Vector. The order is the same every game.

### The human's turn

- Valid cards are raised with a gold outline. Invalid cards are shaded and cannot be selected.
- On a bot's turn, no cards are shaded, so the player can plan ahead.
- A single click or tap plays a card. There is no dragging.
- On a keyboard, the left and right arrows move between valid cards and Enter plays the selected one. The selected card is highlighted.
- When there is no valid card, the Knock button is selected instead, and Enter knocks.
- The player presses a Knock button to end their turn when they have no valid card. The button is disabled whenever they hold one, and lights up when it is needed.
- There is no turn timer.
- The hand is grouped by suit, each from Ace to King. The suits are always in the same order as the table: Spades, Hearts, Clubs, then Diamonds. This alternates black and red, so Hearts and Diamonds are easy to tell apart. When a suit runs out the others stay where they are, even if two of the same colour end up side by side, because cards switching places is confusing.

### What the human can see

- The cards on the table and their own hand
- How many cards each bot has left
- Tooltips on hover, such as which cards a suit needs next, or why a card or Knock can't be used
- Whose turn it is, including while a bot is thinking
- When a player knocks. A bot's box bumps twice, and a bright "Knocked" label stays on it until its next turn. There is also a short knocking sound for every player's knock, including the human's.
- Each bot's name and face. Difficulty is not shown, but the faces hint at it.

### Status line

A short line beside the player's hand says what is happening or what to do next. Screen readers announce it when it changes.

- First turn, holding the 7 of Diamonds: "Play the 7 of Diamonds"
- Any other turn with a valid card: "Play a card"
- No valid card: "No card to play, so knock"
- A bot's turn: "Waiting for Vector…"
- The end of the game: "That's your last card!" or "That's Vector's last card!"

### Starting a new game

- The start screen introduces the three bots, with a "Deal the cards" button and a "How to play" link.
- A "Faster bots" switch shortens the bots' thinking time (see [0001](0001-bots.md)). It is off by default. An "i" beside it explains what it does, on hover, tap or keyboard focus.
- A "Sound" switch turns the sound off. It is on by default.
- An "Animations" switch turns off all movement. It is on by default.

### Menu and settings

- The menu button is in the top right corner of every screen. It offers "How to play" and "Settings", and "New game" while there is a game to leave.
- "Settings" has the same three switches as the start screen. The game pauses while it is open, and changes take effect straight away, so the bots can be made faster partway through a game.

### Learning the rules

- "How to play" is available on the start screen, and at any time from the menu.
- It opens a short, plain-English version of the rules in [0002](0002-game-rules.md). They are split over three panels, each with a small picture, so they are comfortable to read on a phone: how to start and build, when to play or knock, and how to win.
- The game pauses while it is open, and carries on from the same point when it is closed.
- It never opens by itself, so returning players aren't interrupted.
- It works with a keyboard and screen reader. Escape or a click outside closes it.

### End of the game

- The table stays on the screen for a second after the last card is played, so that everyone sees it land. The game is already saved as finished.
- Then the player sees the results: who won, and the cards everyone else had left. If a bot won, the player's own leftover cards come first.
- A "New game" button deals again straight away, with the same settings.
- Confetti falls if the player won. It doesn't fall again if the page is refreshed.

### Games in progress

- The game and the settings are saved in the browser after every change, and resume after a page refresh. Any open dialog is closed.
- A save is checked before it is used. If it is damaged, or from a version of the game that is too different, the player goes to the start screen.
- If the browser refuses to save, the game still works but doesn't resume.
- If the game crashes, a message offers a new game, which clears the save.
- "New game" is in the menu. It abandons the current game, after asking for confirmation. The game pauses while it asks, then returns to the start screen.