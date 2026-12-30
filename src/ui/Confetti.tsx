import type { CSSProperties, JSX } from 'preact';

const PIECES = Array.from({ length: 120 }, (_, index) => index);
const COLOURS: readonly string[] = ['#ffd34d', '#ff6b61', '#fffefa', '#7ad7ff', '#ffa94d'];

/** A number from 0 to 1 for each piece. It looks random because each step size scatters them differently. */
const scatter = (piece: number, step: number): number => (piece * step) % 1;

const pieceStyle = (piece: number): CSSProperties => ({
  '--across': scatter(piece, 0.618),
  '--delay': scatter(piece, 0.414),
  '--speed': scatter(piece, 0.732),
  '--sway': scatter(piece, 0.236) - 0.5,
  '--colour': COLOURS[piece % COLOURS.length],
});

/** Falls once over the whole screen, for about five seconds. */
export function Confetti(): JSX.Element {
  return (
    <div class="confetti" aria-hidden="true">
      {PIECES.map((piece) => (
        <span key={piece} style={pieceStyle(piece)} />
      ))}
    </div>
  );
}
