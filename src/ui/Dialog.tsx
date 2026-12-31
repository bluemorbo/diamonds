import type { ComponentChildren, JSX, TargetedMouseEvent } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';

const openAsModal = (dialog: HTMLDialogElement | null): void => {
  dialog?.showModal();
};

/** Closes the dialog a button is in. The browser then returns the focus to wherever it was before. */
export const closeDialog = (event: TargetedMouseEvent<HTMLButtonElement>): void => {
  event.currentTarget.closest('dialog')?.close();
};

/** The area around a dialog counts as part of it, so the position of the click shows whether it was outside. */
const closeIfOutside = (event: TargetedMouseEvent<HTMLDialogElement>): void => {
  const dialog = event.currentTarget;

  if (event.target !== dialog) {
    return;
  }

  const { left, right, top, bottom } = dialog.getBoundingClientRect();
  const isInsideAcross = event.clientX >= left && event.clientX <= right;
  const isInsideDown = event.clientY >= top && event.clientY <= bottom;

  if (!isInsideAcross || !isInsideDown) {
    dialog.close();
  }
};

type Props = Readonly<{ title: string; onClose: () => void; children: ComponentChildren }>;

/** Opens as soon as it is shown. Escape or a click outside closes it, and the page behind can't be used until then. */
export function Dialog({ title, onClose, children }: Props): JSX.Element {
  const heading = useRef<HTMLHeadingElement>(null);

  // Starts from the title, and goes back to it if it changes, so that screen readers read it first and no button looks as if it has been chosen.
  useLayoutEffect(() => {
    heading.current?.focus();
  }, [title]);

  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- Escape already does this for keyboards
    <dialog class="dialog" aria-labelledby="dialog-title" ref={openAsModal} onClose={onClose} onClick={closeIfOutside}>
      <h2 id="dialog-title" tabIndex={-1} ref={heading}>{title}</h2>
      {children}
    </dialog>
  );
}
