/** Used as a ref, so that keyboards and screen readers start from this element when it appears. */
export const focusOnArrival = (element: HTMLElement | null): void => {
  element?.focus();
};
