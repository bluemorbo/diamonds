import type { ComponentChildren, JSX, TargetedMouseEvent } from 'preact';

const openAsModal = (dialog: HTMLDialogElement | null): void => {
  dialog?.showModal();
};

/** Closes the dialog a button is in. The browser then returns the focus to wherever it was before. */
export const closeDialog = (event: TargetedMouseEvent<HTMLButtonElement>): void => {
  event.currentTarget.closest('dialog')?.close();
};

type Props = Readonly<{ title: string; onClose: () => void; children: ComponentChildren }>;

/** Opens as soon as it is shown. Escape closes it, and the page behind can't be used until then. */
export function Dialog({ title, onClose, children }: Props): JSX.Element {
  return (
    <dialog class="dialog" aria-labelledby="dialog-title" ref={openAsModal} onClose={onClose}>
      <h2 id="dialog-title">{title}</h2>
      {children}
    </dialog>
  );
}
