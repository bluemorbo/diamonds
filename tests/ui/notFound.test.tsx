import { render, screen } from '@testing-library/preact';
import { expect, test } from 'vitest';
import { NotFoundScreen } from '../../src/ui/NotFoundScreen';

test('says that the page is missing, and links to the game', () => {
  render(<NotFoundScreen />);

  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Page not found');
  expect(screen.getByRole('link', { name: 'Go to the game' }).getAttribute('href')).toBe('/');
});
