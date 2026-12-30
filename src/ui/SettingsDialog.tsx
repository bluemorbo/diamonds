import type { JSX } from 'preact';
import type { Settings } from '../session/session';
import { closeDialog, Dialog } from './Dialog';
import { AnimationsSwitch, FasterBotsSwitch, HintsSwitch, SoundSwitch } from './Switches';
import type { Dispatch } from './useSession';

type Props = Readonly<{ settings: Settings; dispatch: Dispatch; onClose: () => void }>;

/** Each change is made straight away, so there is nothing to save or cancel. */
export function SettingsDialog({ settings, dispatch, onClose }: Props): JSX.Element {
  return (
    <Dialog title="Settings" onClose={onClose}>
      <div class="settings">
        <HintsSwitch isOn={settings.hints} dispatch={dispatch} />
        <FasterBotsSwitch isOn={settings.fasterBots} dispatch={dispatch} />
        <SoundSwitch isOn={settings.sound} dispatch={dispatch} />
        <AnimationsSwitch isOn={settings.animations} dispatch={dispatch} />
      </div>
      <button type="button" class="main-button" onClick={closeDialog}>
        Done
      </button>
    </Dialog>
  );
}
