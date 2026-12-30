import type { JSX, TargetedMouseEvent } from 'preact';
import type { Action } from '../session/session';
import { AnimationsSwitch, SoundSwitch } from './Switches';
import type { Dispatch } from './useSession';

const MENU_ID = 'menu';

type Props = Readonly<{ sound: boolean; animations: boolean; dispatch: Dispatch }>;

/** The browser opens the menu, closes it on Escape or an outside click, and returns the focus to the button. */
export function Menu({ sound, animations, dispatch }: Props): JSX.Element {
  // The menu closes first, so its button has the focus again by the time a dialog opens and takes it.
  const closeMenuThen =
    (action: Action) =>
    (event: TargetedMouseEvent<HTMLButtonElement>): void => {
      event.currentTarget.closest<HTMLElement>('[popover]')?.hidePopover();
      dispatch(action);
    };

  return (
    <>
      <button type="button" class="menu-button" aria-label="Menu" title="Menu" popoverTarget={MENU_ID}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>
      <div id={MENU_ID} class="menu" popover="auto">
        <button type="button" onClick={closeMenuThen({ type: 'open-how-to-play' })}>
          How to play
        </button>
        <button type="button" onClick={closeMenuThen({ type: 'ask-for-new-game' })}>
          New game
        </button>
        <SoundSwitch isOn={sound} dispatch={dispatch} />
        <AnimationsSwitch isOn={animations} dispatch={dispatch} />
      </div>
    </>
  );
}
