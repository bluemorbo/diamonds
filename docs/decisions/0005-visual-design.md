# 0005: Visual design

- Date: 29 December 2026
- Status: Decided
- Decided by: Chris

## Context

The finished game should look polished and feel like sitting at a real card table. It also has to stay small (see [0004](0004-stack.md)) and be easy to read on a phone (see [0003](0003-table-and-session.md)).

## Decided

- The style leans into skeuomorphism: things look like the real objects they represent.
- The table has a green felt texture.
- Drop shadows give the cards and table depth.
- On phones, Jacks, Queens and Kings show a large letter and suit, because fine detail gets lost on small screens.
- On desktop, Jacks, Queens and Kings are fully illustrated. If the artwork hasn't loaded, they show the phone version.
- The artwork comes from an open-source SVG set. First choice is Adrian Kennard's, which is released under CC0 (public domain, no attribution needed). Check the licence and optimise the files before adding them.
- Light comes from one direction, so all shadows agree. A card's shadow grows as it lifts and shrinks as it lands.
- Polish is judged by eye on real devices. Automated tests can only catch accidental changes.

### Movement

- Played cards slide from the player's seat to the table, and a knock has its own small movement.
- Movement is unhurried and easy to follow. A card takes about half a second to reach the table, to be tuned by eye.
- The "fast" option shortens the bots' thinking time, not the movement.
- Players who have asked their device for reduced motion get little or no animation.

### Accessibility

- The whole game can be played with a keyboard. See [0003](0003-table-and-session.md) for the controls.
- The selected card has a strong highlight that looks clearly different from the one marking valid cards, for example a raised card with a thick outline.
- Nothing relies on colour alone, including suits, valid cards and whose turn it is.
- Text and card values have strong contrast against their background.
- Screen readers announce each card, play and knock, and whose turn it is.
