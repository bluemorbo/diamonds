# 0003: Table and session

- Date: 29 December 2026
- Decided by: Chris

## Context

The game rules are in [0002](0002-game-rules.md) and the bots are described in [0001](0001-bots.md). This covers what the human player sees and does, and what happens to a game in progress.

## Decision

### Seating

- Clockwise from the human: Rusty, Cog, Vector. The order is the same every game.

### The human's turn

- Valid cards are highlighted. Invalid cards cannot be selected.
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

### Games in progress

- The game is saved in the browser and resumes after a page refresh.
- A New Game button abandons the current game, after asking for confirmation.