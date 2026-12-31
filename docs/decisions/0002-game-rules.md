# 0002: Game Rules

- Date: 29 December 2026
- Decided by: Chris

## Context

The aim of the game is to play all the cards in the user's hand before everyone else. This is done by playing one valid 
card per turn until they have no more to play. 

## Decision

- To begin the game, a 52-card deck of cards is shuffled, then dealt equally across the players (13 cards each).
- Whoever has the 7 of Diamonds goes first once the cards are dealt. They must play the 7 of Diamonds as their first card.
- The player to the left goes next, in clockwise order.
- After that, each player must play a 7 of another suit (Spades, Hearts, Clubs) OR a card that is the same suit as, and one value higher or lower than, a card already on the table.
- Aces are low. Each suit runs from its 7 down to the Ace and up to the King, and stops at both ends.
- If a player can play a card, they must.
- A player may only "knock" if they have no valid cards to play, the player then ends their turn.
- A player wins once they have no more cards in their hand. Only first place is a win.
- If the human wins, the bots carry on for second, third and fourth place. They keep to the same rules and make their own choices, and anyone who has finished is skipped. The last player holding cards is fourth. 
- If a bot wins, the human chooses between a new game and playing on. Playing on carries on from the same table without the bot that won, starting with the next player to its left. If another bot finishes, the game carries on without stopping. The game ends when the human finishes, with any places left worked out as above, or when they are the last one holding cards, which makes them fourth.
- Each game is standalone. There are no points, and nothing that happened in one game affects the next. The game does count where the player finished each time (see [0003](0003-table-and-session.md#your-results)).
- When a particular suit is completed, the suit is collapsed into a pile with the King on the top.