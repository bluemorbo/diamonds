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
- A player wins once they have no more cards in their hand. The game ends immediately, and the other players are not ranked.
- Each game is standalone. There is no scoring, and no results carry over between games.
- When a particular suit is completed, the suit is collapsed into a pile with the King on the top.