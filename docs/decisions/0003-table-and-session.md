# 0003: Table and session

- Date: 29 December 2026
- Decided by: Chris

## Context

The game rules are in [0002](0002-game-rules.md) and the bots are described in [0001](0001-bots.md). This covers what the human player sees and does, and what happens to a game in progress.

## Decision

### Devices and hosting

- The game works on mobile as well as desktop. The layout is designed for phones first.
- It is hosted as a static website, so people can play it anywhere. There is no game server.

### Seating

- Clockwise from the human: Rusty, Cog, Vector. The order is the same every game.

### The human's turn

- Valid cards are highlighted. Invalid cards cannot be selected.
- A single click or tap plays a card. There is no dragging.
- On a keyboard, the left and right arrows move between valid cards and Enter plays the selected one. The selected card is highlighted.
- When there is no valid card, the Knock button is selected instead, and Enter knocks.
- The player presses a Knock button to end their turn when they have no valid card. The button is disabled whenever they hold one.
- There is no turn timer.

### What the human can see

- The cards on the table and their own hand
- How many cards each bot has left
- Whose turn it is, including while a bot is thinking
- When a player knocks
- Each bot's name and difficulty

### Starting a new game

- The player is offered a "fast" option, which shortens the bots' thinking time (see [0001](0001-bots.md)). It is off by default.

### Learning the rules

- A "How to play" button is available when starting a new game and at any point during one.
- It opens a short, plain-English version of the rules in [0002](0002-game-rules.md), with a small picture of cards being played either side of a 7.
- The game pauses while it is open, and carries on from the same point when it is closed.
- It never opens by itself, so returning players aren't interrupted.
- It works with a keyboard and screen reader, and Escape closes it.

### End of the game

- The player sees the results: who won, and the cards everyone else had left.
- They can start a new game from there, with the same "fast" option.

### Games in progress

- The game is saved in the browser and resumes after a page refresh.
- A New Game button abandons the current game, after asking for confirmation.