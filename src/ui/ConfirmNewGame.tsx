import type { JSX } from 'preact';
import { closeDialog, Dialog } from './Dialog';

type Props = Readonly<{ onClose: () => void; onConfirm: () => void }>;

export function ConfirmNewGame({ onClose, onConfirm }: Props): JSX.Element {
  return (
    <Dialog title="Start a new game?" onClose={onClose}>
      <p>You will lose the game you are playing.</p>
      <button type="button" class="main-button" onClick={closeDialog}>
        Keep playing
      </button>
      <button type="button" class="link-button" onClick={onConfirm}>
        Leave this game
      </button>
    </Dialog>
  );
}
