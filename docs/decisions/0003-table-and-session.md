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

- Finding a card to play is part of the fun, so the game doesn't point them out unless hints are on (see below).
- The player can try any card. If it isn't valid, it shakes and stays in the hand, and the status line says why. There is no penalty, and they can try again.
- On a bot's turn, the cards look the same but can't be played, so the player can plan ahead.
- A single click or tap plays a card. There is no dragging.
- On a keyboard, the left and right arrows move between the cards and the Knock button, and Enter plays the selected one. The selected card is highlighted.
- The player presses a Knock button to end their turn when they have no valid card. If they do have one, the button shakes and the status line tells them so, but not which card.
- There is no limit on how long a turn can take.
- The hand is grouped by suit, each from Ace to King. The suits are always in the same order as the table: Spades, Hearts, Clubs, then Diamonds. This alternates black and red, so Hearts and Diamonds are easy to tell apart. When a suit runs out the others stay where they are, even if two of the same colour end up side by side, because cards switching places is confusing.

### Hints

"Show hints" is off by default. With it on:

- Valid cards are raised with a gold outline. Invalid cards are shaded and can't be chosen.
- The Knock button is disabled whenever there is a valid card, and lights up when it is needed.
- The arrow keys only move between valid cards. When there are none, Knock is selected instead.
- The status line and tooltips say what to do next, such as "Play the 7 of Diamonds" and "Next: 4 or 10 of Spades".

### Offering a hint

With "Show hints" off, a player who seems stuck is offered a hint, so that nobody is left staring at the table.

- A small "Need a hint?" button appears beside the status line after 10 seconds of the player's turn, or straight after their second wrong move in the same turn.
- Pressing it shows the same hints as above, with every card that can be played, for the rest of that turn. It doesn't pick out the best one, because choosing is the player's job.
- It appears whether or not there is a card to play, so it doesn't give anything away.
- The 10 seconds stop while a dialog is open or the player is looking at another tab. A wrong move doesn't start them again.
- Nothing that can be tapped moves when it appears. It never takes the keyboard's focus, the arrow keys skip it, and screen readers mention it once.
- It is gone by the next turn, or when the page is refreshed. There is no setting for it, because it is easy to ignore.

### What the human can see

- The cards on the table and their own hand
- How many cards each bot has left, as a number on a card back on every screen
- Tooltips on hover, such as how far a suit has got, or how many cards a bot has left
- Whose turn it is, including while a bot is thinking
- When a player knocks. A bot's box bumps twice, and a bright "Knocked" label stays on it until its next turn. There is also a short knocking sound for every player's knock, including the human's.
- The last card each bot played. It stays on the bot's box, in the same place as "Knocked", until its next turn. It is always in the same place so that players can quickly check what a bot did.
- Each bot's name and face. Difficulty is not shown, but the faces hint at it.

### Status line

A short line beside the player's hand says what is happening or what to do next. Screen readers announce it when it changes. How it stands out is in [0005](0005-visual-design.md).

- The human's turn: "Your turn", or "You go first" at the start of a game
- After a card that isn't valid: "That card doesn't fit yet", or "7 of Diamonds goes first" at the start of a game
- After a knock with a valid card in hand: "You have a card to play"
- The human's turn with hints on: "Play the 7 of Diamonds", "Play a card" or "No card to play, so knock"
- A bot's turn: "Waiting for Vector…"
- The end of the game: "That's your last card!" or "That's Vector's last card!"

### Starting a new game

- The start screen introduces the three bots, with a "Deal the cards" button and a "How to play" link.
- A "Show hints" switch points out the cards that can be played (see above). It is off by default, and has an "i" that explains it too.
- A "Faster bots" switch shortens the bots' thinking time (see [0001](0001-bots.md)). It is off by default. An "i" beside it explains what it does, on hover, tap or keyboard focus.

### Menu and settings

- The menu button is in the top right corner of every screen. It offers "How to play", "Your results" and "Settings", and "New game" while there is a game to leave.
- "Settings" has the two switches from the start screen, and two more that are on by default: "Sound", and "Animations", which turns off all movement. Four switches would not fit on the start screen of a small phone. The game pauses while it is open, and changes take effect straight away, so hints can be turned on partway through a turn.

### Learning the rules

- "How to play" is available on the start screen, and at any time from the menu.
- It opens a short, plain-English version of the rules in [0002](0002-game-rules.md). They are split over three panels, each with a small picture, so they are comfortable to read on a phone: how to start and build, when to play or knock, and how to win.
- The game pauses while it is open, and carries on from the same point when it is closed.
- It never opens by itself, so returning players aren't interrupted.
- It works with a keyboard and screen reader. Escape or a click outside closes it.

### End of the game

- The table stays on the screen for a second after the last card is played, so that everyone sees it land. The game is already saved as finished.
- Then the player sees the results.
  - If they won, they see the order everyone finished in, and the cards each bot had left at the moment they won, so they can tell a close game from a runaway win. The bots' remaining turns are worked out behind the scenes, so there is nothing to watch or wait for. The order stays the same if the page is refreshed.
  - If a bot won, they see the same list with the bot in 1st, and a dash instead of a place for everyone still holding cards. The player comes straight after the winner, then the bots in their usual order, so the dashes don't suggest who is ahead. A "Play on" button below "New game" lets them play for the other places. It is a choice, so nobody has to finish a game they have lost.
  - Until the game is over, each bot only shows how many cards it has left, which the player could already see at the table. Showing which cards they are would give an unfair advantage to anyone who plays on. The player's own cards are still shown. Someone who starts a new game instead never sees what the bots were holding.
  - If they played on, they see where they came, such as "You came second", then the finishing order and any cards that were left.
- A "New game" button deals again straight away, with the same settings.
- A "Your results" link is below it, beside "Play on" when that is there, so that the smallest phones still don't need to scroll.
- While the player plays on, a bot that has finished shows its place, such as "1st", where its last card or "Knocked" would be. The place stays there until the end.
- Confetti only falls if the player won. It doesn't fall for second or third. It doesn't fall again if the page is refreshed.

### Your results

"Your results" shows how the player has done over time, to give them a reason to come back.

- It is a dialog, opened from the menu on any screen or from the results screen. The results screen itself has no room for it on a small phone. The game pauses while it is open.
- It shows how many games were played and won, then a bar for each of first, second, third, fourth and "Didn't finish". The bars add up to the games played. Only first is a win.
- As soon as a bot wins, the game counts as "Didn't finish". If the player plays on to the end, it moves to second, third or fourth. If they start a new game or never come back, it stays where it is, because we can't assume a place they didn't play for.
- Leaving a game before anyone has won doesn't count.
- Wins with hints count like any other.
- Each game counts once, even if the page is refreshed. Everyone starts from zero, because earlier games weren't recorded.
- "Clear results" sets everything back to zero, after asking for confirmation. If the player clears them and then finishes a game they were playing on, that game counts in its place, and "Didn't finish" never goes below zero.
- Before any games have been counted, a sentence says what will appear, and there is nothing to clear.
- They are kept in the player's own browser, so they don't follow the player to another device. They are saved separately from the game, so that a crash, a damaged save or a new version of the game doesn't wipe them.
- They are checked before they are used, like a saved game. If the browser refuses to save, the game still works, but the results are lost when the page closes.
- Left out: winning streaks, because the deal decides too much, and which bot wins most often.

### Games in progress

- The game and the settings are saved in the browser after every change, and resume after a page refresh. Any open dialog is closed.
- An offer of a hint, or a hint that was showing, is not saved.
- A save is checked before it is used. If it is damaged, or from a version of the game that is too different, the player goes to the start screen, with their settings kept.
- If the browser refuses to save, the game still works but doesn't resume.
- If the game crashes, a message offers a new game, which clears the save apart from the settings.
- "New game" is in the menu. It abandons the current game, after asking for confirmation. The game pauses while it asks, then returns to the start screen.