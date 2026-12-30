import type { CSSProperties, JSX } from 'preact';
import type { Bot } from '../engine/bots';
import type { Mood } from '../session/mood';

/** One part of a face: where it is, its size, and how many degrees it is tilted. */
type Part = readonly [x: number, y: number, width: number, height: number, tilt?: number];

/** The same parts in the same order for every mood, so that each one can move to its new place when the mood changes. */
type Expressions = Readonly<Record<Mood, readonly Part[]>>;

type Face = Readonly<{ Head: () => JSX.Element; colour: string; roundness: number; expressions: Expressions }>;

/** An old television with a pixel smile. It wears its heart on its sleeve. */
function RustyHead(): JSX.Element {
  return (
    <>
      <g fill="none" stroke="#e9e4d6" stroke-width="2" stroke-linecap="round">
        <path class="left-antenna" d="M14 9 9 3" />
        <path class="right-antenna" d="M26 9 31 3" />
      </g>
      <rect x="3" y="8" width="34" height="28" rx="7" fill="#b5622d" />
      <rect x="7" y="12" width="26" height="20" rx="5" fill="#1c2b20" />
    </>
  );
}

const RUSTY: Face = {
  Head: RustyHead,
  colour: '#8df09a',
  roundness: 0,
  // Three parts for each eye, four for the mouth, and a tear.
  expressions: {
    normal: [
      [12, 16, 1.5, 4],
      [13.2, 16, 1.6, 4],
      [14.5, 16, 1.5, 4],
      [24, 16, 1.5, 4],
      [25.2, 16, 1.6, 4],
      [26.5, 16, 1.5, 4],
      [12, 24, 3, 3],
      [15, 26, 10, 3],
      [25, 24, 3, 3],
      [17, 27, 6, 2],
      [29, 19, 0, 0],
    ],
    unhappy: [
      [12, 18, 1.5, 3],
      [13.2, 18, 1.6, 3],
      [14.5, 18, 1.5, 3],
      [24, 18, 1.5, 3],
      [25.2, 18, 1.6, 3],
      [26.5, 18, 1.5, 3],
      [12, 26, 3, 3],
      [15, 24, 10, 3],
      [25, 26, 3, 3],
      [17, 24, 6, 2],
      [28, 22, 2, 3],
    ],
    happy: [
      [11, 18, 2, 2],
      [13, 16, 2, 2],
      [15, 18, 2, 2],
      [23, 18, 2, 2],
      [25, 16, 2, 2],
      [27, 18, 2, 2],
      [12, 22, 8.5, 3],
      [14, 24.5, 12, 3.5],
      [19.5, 22, 8.5, 3],
      [17, 27.5, 6, 2.5],
      [29, 19, 0, 0],
    ],
  },
};

/** A plain monitor. It barely lets anything show. */
function CogHead(): JSX.Element {
  return (
    <>
      <rect x="17" y="34" width="6" height="4" rx="1" fill="#46626f" />
      <rect x="3" y="6" width="34" height="28" rx="4" fill="#5d7f93" />
      <rect x="6" y="9" width="28" height="22" rx="2" fill="#0f2632" />
    </>
  );
}

const COG: Face = {
  Head: CogHead,
  colour: '#7fd6ff',
  roundness: 0,
  // Two eyes, then three parts for the mouth.
  expressions: {
    normal: [
      [10, 16, 7, 3],
      [23, 16, 7, 3],
      [13, 25, 5, 2.5],
      [17.5, 25, 5, 2.5],
      [22, 25, 5, 2.5],
    ],
    unhappy: [
      [10, 18, 7, 2],
      [23, 18, 7, 2],
      [13, 26, 5, 2.5],
      [17.5, 24, 5, 2.5],
      [22, 26, 5, 2.5],
    ],
    happy: [
      [10, 14, 7, 5],
      [23, 16.5, 7, 2.5],
      [11, 22, 2.5, 3],
      [13, 24, 14, 2.5],
      [26.5, 22, 2.5, 3],
    ],
  },
};

/** A dark dome with an angry red stare. A bad loser, and a worse winner. */
function VectorHead(): JSX.Element {
  return (
    <>
      <path d="M5 14Q5 3 20 3T35 14V30Q35 37 20 37T5 30Z" fill="#6a4a8f" />
      <path d="M8 15Q8 7 20 7T32 15V28Q32 33 20 33T8 28Z" fill="#120d1c" />
      <path
        class="grin"
        d="M10.8 22.3 14.6 26 17.2 23.8 20 27 22.8 23.8 25.4 26 29.2 22.3Q27 31.5 20 31.5T10.8 22.3Z"
        fill="#ff4b55"
      />
    </>
  );
}

const VECTOR: Face = {
  Head: VectorHead,
  colour: '#ff4b55',
  roundness: 1.4,
  // Two eyes, then three parts for the mouth, which hide behind the grin when it is happy.
  expressions: {
    normal: [
      [10.2, 16, 9.2, 3, 28],
      [20.6, 16, 9.2, 3, -28],
      [13, 26, 6, 2],
      [16, 26, 8, 2],
      [21, 26, 6, 2],
    ],
    unhappy: [
      [8.6, 14.8, 10.8, 3.4, 40],
      [20.6, 14.8, 10.8, 3.4, -40],
      [12.8, 26.4, 5.6, 2, -32],
      [17, 25, 6, 2],
      [21.6, 26.4, 5.6, 2, 32],
    ],
    happy: [
      [9.5, 15, 10, 4, 30],
      [20.5, 15, 10, 4, -30],
      [16, 28.5, 3, 1],
      [18, 28.5, 4, 1],
      [21, 28.5, 3, 1],
    ],
  },
};

const FACES: Readonly<Record<Bot, Face>> = { rusty: RUSTY, cog: COG, vector: VECTOR };

/** These are styles, not attributes, so that the browser can animate them. */
const partStyle = ([x, y, width, height, tilt = 0]: Part): CSSProperties => ({
  x: `${x}px`,
  y: `${y}px`,
  width: `${width}px`,
  height: `${height}px`,
  transform: `rotate(${tilt}deg)`,
});

export function BotFace({ bot, mood = 'normal' }: Readonly<{ bot: Bot; mood?: Mood }>): JSX.Element {
  const { Head, colour, roundness, expressions } = FACES[bot];

  return (
    <svg class={`bot-face ${bot}-face ${mood}`} viewBox="0 0 40 40" aria-hidden="true">
      <Head />
      {expressions[mood].map((part, index) => (
        <rect key={index} class="face-part" style={partStyle(part)} rx={roundness} fill={colour} />
      ))}
    </svg>
  );
}
