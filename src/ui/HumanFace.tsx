import type { JSX } from 'preact';
import type { Mood } from '../session/mood';

const GLOW = '#ffe3b0';

function NormalExpression(): JSX.Element {
  return (
    <>
      <g fill={GLOW}>
        <ellipse cx="14.6" cy="18" rx="1.9" ry="2.5" />
        <ellipse cx="25.4" cy="18" rx="1.9" ry="2.5" />
      </g>
      <path d="M16.4 24.2Q20 26.8 23.6 24.2" fill="none" stroke={GLOW} stroke-width="2" stroke-linecap="round" />
    </>
  );
}

function HappyExpression(): JSX.Element {
  return (
    <>
      <path
        d="M12.2 19Q14.6 14.6 17 19M23 19Q25.4 14.6 27.8 19"
        fill="none"
        stroke={GLOW}
        stroke-width="2.2"
        stroke-linecap="round"
      />
      <path d="M14.6 22.4H25.4Q24.6 29 20 29T14.6 22.4Z" fill={GLOW} />
    </>
  );
}

function UnhappyExpression(): JSX.Element {
  return (
    <>
      <g fill={GLOW}>
        <ellipse cx="14.6" cy="19.2" rx="1.8" ry="2" />
        <ellipse cx="25.4" cy="19.2" rx="1.8" ry="2" />
      </g>
      <g fill="none" stroke={GLOW} stroke-linecap="round">
        <path d="M12.2 16 16.2 14.2M27.8 16 23.8 14.2" stroke-width="1.5" />
        <path d="M16.6 26.6Q20 23.4 23.4 26.6" stroke-width="2" />
      </g>
    </>
  );
}

const EXPRESSIONS: Readonly<Record<Mood, () => JSX.Element>> = {
  normal: NormalExpression,
  happy: HappyExpression,
  unhappy: UnhappyExpression,
};

/** An astronaut's helmet, so that the player isn't given a gender, an age or a skin tone. */
export function HumanFace({ mood }: Readonly<{ mood: Mood }>): JSX.Element {
  const Expression = EXPRESSIONS[mood];

  return (
    <svg class={`human-face ${mood}`} viewBox="0 0 40 40" aria-hidden="true">
      <g fill="#c9a24a">
        <rect x="1.5" y="15" width="6" height="12" rx="2.5" />
        <rect x="32.5" y="15" width="6" height="12" rx="2.5" />
      </g>
      <path d="M4 20Q4 3 20 3T36 20V28Q36 37 27 37H13Q4 37 4 28Z" fill="#f1ead8" />
      <path d="M36 20V28Q36 37 27 37H13Q8 37 5.6 34 30 35 31 9 36 13 36 20Z" fill="#cfc5ab" />
      <rect x="7.5" y="9.5" width="25" height="21.5" rx="9.5" fill="#1d3350" />
      <path d="M11 17Q11.5 13 15 12.5" fill="none" stroke="#8fb4d8" stroke-width="1.6" stroke-linecap="round" />
      <Expression />
    </svg>
  );
}
