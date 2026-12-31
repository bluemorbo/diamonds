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
- On desktop, and on tablets held upright, Jacks, Queens and Kings are fully illustrated. They show the phone version until all the artwork has loaded, and wherever cards are drawn very small, such as the leftover cards on the results screen.
- The artwork is from [Adrian Kennard's SVG playing cards](https://www.me.uk/cards/), based on 19th century Goodall & Son designs. He released them under CC0: public domain, with no attribution needed.
- We kept only the figures and their frames, changed the colours to the game's own, and simplified the files with SVGO. A corner of each picture is left out, so the letter and suit are as easy to read as on any other card.
- Light comes from one direction, so all shadows agree. A card's shadow grows as it lifts and shrinks as it lands.
- Polish is judged by eye on real devices. Automated tests can only catch accidental changes.

### Layout

- Each suit is a row, from Ace to King. The rows are Spades, Hearts, Clubs, then Diamonds, so black and red alternate. The cards sit in a shallow recessed "well" in the felt, below the surface, so their shadows never spill over its edge. The cards in a row always overlap, so rows are only as wide as they need to be.
- The bots are in a strip along the top on phones, and seated around the table on desktop: Rusty left, Cog top, Vector right.
- On a screen too short to stack everything, such as a phone on its side, the bots are in a column on the left of the table instead. The start and results screens are in two columns. The status line is above the hand, so that cards are wide enough to tap reliably.
- The player's hand is in two rows on phones and one row on anything wider, on a wooden rail. The rail has no title, only the status line described in [0003](0003-table-and-session.md).
- "How to play", "Your results", "Settings" and "New game" are behind a menu button, because they are rarely needed once someone knows the game.
- On desktop, the table is in the middle of the screen when there is room, with Cog halfway between it and the top. Nothing needs scrolling.
- The desktop layout is designed for a laptop, 1280 by 800. On larger screens everything grows in proportion, except the dialogs, menu and settings switches. On very wide screens, the status line and Knock stay near the hand.
- Tablets held upright use the phone layout, with a bigger table.
- On desktop, the start, how to play and results screens use the same content as on phones, in the middle of the table.
- The page for addresses that don't exist looks like the start screen. The fan of cards spells out 404, with a tearful Rusty as the zero, and the wooden panel has one button, which goes to the game. On a screen that is wider than it is tall, the button has no wooden panel. Nothing on it moves.
- If the game crashes, the message and its button sit together in the middle of the screen.

### Look

- The background is calm and doesn't compete with the cards. The felt has only a faint texture.
- The wooden rail is the richest part: visible grain and a brass edge.
- The felt and wood are two small repeating images, about 3 KB and 4 KB. They were generated from random noise, so there is no artist's licence to follow. They are grey, and darken the colour behind them, so the colours can be changed in the CSS.
- The last card a bot played is a small paper label on the bottom edge of its box, such as "K♣". It looks like a card, so it isn't confused with the gold "Knocked" label.
- Bots sit in flat, plain boxes. Card backs are blue with a muted border, not red or white. The number of cards left is on the card back on phones, and on the front one of the fan on desktop. On the results screen, a bot that could still play on has the same numbered card back, the size of the leftover cards and in line with them.
- There are two styles of button: brass for the main action, and underlined text for anything secondary, such as "How to play" and "Back".
- Knock is a brass outline on the player's turn, because it is only for when they are stuck. It is flat and faded when it can't be pressed. It only turns solid brass when hints are showing and there is no card to play. Without hints it looks the same on every turn, so it doesn't give anything away.
- "Need a hint?" is underlined text that fades in on the rail. It is plainer than Knock, so it doesn't look like the next thing to press.
- Whose turn it is shows in the status line. "Your turn" is the largest and boldest, and "Waiting for…" is lighter and thinner, so they are easy to tell apart without relying on colour. The words always start in the same place. On a bot's turn, that bot also has a gold outline and three dots.
- Buttons, switches and cards that can be chosen get lighter under the cursor. When pressed, buttons and cards shrink and darken, as if pushed away from the player. Switches slide instead.

### Your results

- A paper dialog like the others. The title stands out most, then the bar chart. The games played and won are in a quiet strip between them, in plain lettering smaller than the title, with half the width each.
- The bars are felt green, and "Didn't finish" is a muted brown, because it isn't a place. Every bar has its name and number beside it, so nothing relies on colour. The longest bar fills the width, and the rest are in proportion.
- "Clear results" is underlined text, so it is plainer than "Done".
- On the results screen, "Play on" and "Your results" each fill half the width of "New game", with a gap between them, so they are easy to tap without hitting the wrong one. Their words line up with its left and right edges. The highlight under the cursor, and the keyboard's outline, fit around the words. When "Your results" is on its own, it is in the middle.

### Bots

- Each bot is a face on a screen: Rusty is an old TV with a pixel smile, Cog is a plain monitor, and Vector is a dark dome with an angry red stare.
- Their looks hint at how tough they are.
- Their faces show their mood, and change smoothly from one to the next:
  - Unhappy from a knock until their next turn, and when somebody else wins. Rusty is tearful, Cog tilts with a wobbly mouth, and Vector scowls.
  - Happy when they win, and for as long as the player plays on. A bot that finishes second or third looks normal while it waits. Rusty bounces, Cog raises an eyebrow and smiles a little, and Vector cackles with an evil grin.

### Player

- On the results screen, the player is an astronaut's helmet with a face behind the visor, beside "You" in the finishing order. It isn't recognisably a person, so it doesn't suggest a gender, age or skin tone, and it is drawn in the same style as the bots.
- It is happy when the player wins, and unhappy when they haven't finished. If they play on and finish second or third, it looks normal. It doesn't move.
- The helmet isn't shown large. When the player finishes, the card they finished on is at the top of the results instead. A big face there always means that a bot won.

### Logo

- "Diamonds" in ivory art deco lettering, between fine brass lines with a cut red gem in the middle. Light crosses the gem once as the start screen opens.
- During a game there is only room for the name, with the gem as the dot of its "i". The gem alone is the icon for browser tabs and home screens.
- Links to the game show `public/share.jpg`: the logo, the fan of cards and the bots.
- The lettering is an outline taken from the Limelight font, so it looks the same everywhere and there is no font to download. Its licence, the SIL Open Font License, allows this.

### Movement

- Played cards slide to the table, growing or shrinking to fit as they go. A bot's card comes from its seat, and the human's from its place in the hand.
- When a suit is finished, its cards slide together into a pile once the last one has landed.
- A knock is two quick bumps, in time with the sound: a bot's box, or the human's hand and Knock button.
- A card or Knock button that can't be used shakes quickly from side to side, like a shake of the head.
- Movement is unhurried and easy to follow. A card takes 0.625 seconds to reach the table, to be tuned by eye. The next bot's gold outline, dots and thinking time only start once it has landed (see [0001](0001-bots.md)). The player never has to wait for a card to land.
- When the player wins, confetti falls once over the results, for about five seconds. Some pieces are diamonds. It never blocks a click.
- Cards already on the table stay still when a saved game is reopened.
- The "fast" option shortens the bots' thinking time, not the movement.
- Players who have asked their device for reduced motion get no animation: cards and piles go straight to their places, and there is no confetti. The "Animations" switch does the same for everyone else.

### Possible future updates

- More small animations, such as faces that change while a bot is thinking.
- More surface detail on desktop, where there is more room for it.
- A hand that scrolls sideways on phones, with bigger cards in one row, as an alternative to two rows.

### Accessibility

- The whole game can be played with a keyboard. See [0003](0003-table-and-session.md) for the controls.
- The selected card has a strong highlight that looks clearly different from the one marking valid cards, for example a raised card with a thick outline.
- In Windows high contrast mode, cards keep their own colours.
- Nothing relies on colour alone, including suits, valid cards and whose turn it is.
- Text and card values have a contrast of at least 4.5:1 against their background, including on disabled buttons and shaded cards.
- Screen readers announce each card, play and knock, and whose turn it is.
