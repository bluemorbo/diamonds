import type { ComponentChildren, JSX } from 'preact';
import { useId } from 'preact/hooks';
import type { Dispatch } from './useSession';

type SwitchProps = Readonly<{
  label: string;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
  children?: ComponentChildren;
}>;

/** Anything inside it is shown beside the label. */
function Switch({ label, isOn, onChange, children }: SwitchProps): JSX.Element {
  const id = useId();

  return (
    <div class="switch">
      <label for={id}>{label}</label>
      {children}
      <input
        id={id}
        type="checkbox"
        // oxlint-disable-next-line jsx-a11y/role-has-required-aria-props -- a checkbox already tells screen readers if it is on
        role="switch"
        checked={isOn}
        onChange={(event) => onChange(event.currentTarget.checked)}
      />
    </div>
  );
}

type InfoProps = Readonly<{ label: string; children: string }>;

/** An "i" that explains something on hover, tap or keyboard focus. The styles show and hide the explanation. */
function Info({ label, children }: InfoProps): JSX.Element {
  const id = useId();

  return (
    <>
      <button type="button" class="info-button" aria-label={label} aria-describedby={id}>
        <span aria-hidden="true">i</span>
      </button>
      <span class="tooltip" role="tooltip" id={id}>
        {children}
      </span>
    </>
  );
}

type Props = Readonly<{ isOn: boolean; dispatch: Dispatch }>;

export function HintsSwitch({ isOn, dispatch }: Props): JSX.Element {
  return (
    <Switch label="Show hints" isOn={isOn} onChange={(hints) => dispatch({ type: 'set-hints', hints })}>
      <Info label="About hints">Points out the cards you can play, and when to knock.</Info>
    </Switch>
  );
}

export function FasterBotsSwitch({ isOn, dispatch }: Props): JSX.Element {
  return (
    <Switch
      label="Faster bots"
      isOn={isOn}
      onChange={(fasterBots) => dispatch({ type: 'set-faster-bots', fasterBots })}
    >
      <Info label="About faster bots">Bots spend less time thinking, but play just as well.</Info>
    </Switch>
  );
}

export function AnimationsSwitch({ isOn, dispatch }: Props): JSX.Element {
  return (
    <Switch
      label="Animations"
      isOn={isOn}
      onChange={(animations) => dispatch({ type: 'set-animations', animations })}
    />
  );
}

export function SoundSwitch({ isOn, dispatch }: Props): JSX.Element {
  return <Switch label="Sound" isOn={isOn} onChange={(sound) => dispatch({ type: 'set-sound', sound })} />;
}
