import type { JSX } from 'preact';
import type { Bot } from '../engine/bots';

/** An old television with a pixel smile. */
function RustyFace(): JSX.Element {
  return (
    <>
      <path d="M14 9 9 3M26 9 31 3" fill="none" stroke="#e9e4d6" stroke-width="2" stroke-linecap="round" />
      <rect x="3" y="8" width="34" height="28" rx="7" fill="#b5622d" />
      <rect x="7" y="12" width="26" height="20" rx="5" fill="#1c2b20" />
      <path d="M12 16h4v4h-4zM24 16h4v4h-4zM12 24h3v3h-3zM15 26h10v3H15zM25 24h3v3h-3z" fill="#8df09a" />
    </>
  );
}

/** A plain monitor with a level expression. */
function CogFace(): JSX.Element {
  return (
    <>
      <rect x="17" y="34" width="6" height="4" rx="1" fill="#46626f" />
      <rect x="3" y="6" width="34" height="28" rx="4" fill="#5d7f93" />
      <rect x="6" y="9" width="28" height="22" rx="2" fill="#0f2632" />
      <path d="M10 16h7v3h-7zM23 16h7v3h-7zM13 25h14v2.5H13z" fill="#7fd6ff" />
    </>
  );
}

/** A dark dome with an angry red stare. */
function VectorFace(): JSX.Element {
  return (
    <>
      <path d="M5 14Q5 3 20 3T35 14V30Q35 37 20 37T5 30Z" fill="#6a4a8f" />
      <path d="M8 15Q8 7 20 7T32 15V28Q32 33 20 33T8 28Z" fill="#120d1c" />
      <path d="M12 16 17.5 19M28 16 22.5 19" fill="none" stroke="#ff4b55" stroke-width="3" stroke-linecap="round" />
      <path d="M14 27H26" fill="none" stroke="#ff4b55" stroke-width="2" stroke-linecap="round" />
    </>
  );
}

const FACES: Readonly<Record<Bot, () => JSX.Element>> = { rusty: RustyFace, cog: CogFace, vector: VectorFace };

export function BotFace({ bot }: Readonly<{ bot: Bot }>): JSX.Element {
  const Face = FACES[bot];

  return (
    <svg class="bot-face" viewBox="0 0 40 40" aria-hidden="true">
      <Face />
    </svg>
  );
}
