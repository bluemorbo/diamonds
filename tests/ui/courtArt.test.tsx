import { act } from '@testing-library/preact';
import { expect, test } from 'vitest';
import { newSession } from '../../src/session/session';
import { show, whenCourtArtIsReady } from './testHelpers';

const illustrated = (): Element | null => document.querySelector('.illustrated');

test('the Jacks, Queens and Kings stay plain until all their pictures have arrived', async () => {
  show(newSession(1));
  expect(illustrated()).toBeNull();

  const [showArt] = whenCourtArtIsReady.mock.calls[0] ?? [];
  await act(() => showArt?.());

  expect(illustrated()).not.toBeNull();
});
