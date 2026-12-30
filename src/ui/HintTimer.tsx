import { useEffect, useReducer, useState } from 'preact/hooks';

const SECONDS_BEFORE_OFFER = 10;

const isPageVisible = (): boolean => document.visibilityState === 'visible';

/** Whether the player is looking at this tab, rather than another one. */
const usePageVisible = (): boolean => {
  const [isVisible, setIsVisible] = useState(isPageVisible);

  useEffect(() => {
    const onChange = (): void => {
      setIsVisible(isPageVisible());
    };

    document.addEventListener('visibilitychange', onChange);

    return () => {
      document.removeEventListener('visibilitychange', onChange);
    };
  }, []);

  return isVisible;
};

type Props = Readonly<{ isPaused: boolean; onTimeUp: () => void }>;

/** Draws nothing. Counts how long the player has been looking at their turn, for as long as it is on the page. */
export function HintTimer({ isPaused, onTimeUp }: Props): null {
  const [secondsWaited, addSecond] = useReducer<number, void>((seconds) => seconds + 1, 0);
  const isVisible = usePageVisible();
  const isCounting = isVisible && !isPaused;
  const isTimeUp = secondsWaited >= SECONDS_BEFORE_OFFER;

  useEffect(() => {
    if (!isCounting) {
      return undefined;
    }

    const timer = setInterval(() => {
      addSecond();
    }, 1000);

    return () => {
      clearInterval(timer);
    };
  }, [isCounting]);

  useEffect(() => {
    if (isTimeUp) {
      onTimeUp();
    }
    // oxlint-disable-next-line react/exhaustive-deps -- only the time running out should make the offer
  }, [isTimeUp]);

  return null;
}
