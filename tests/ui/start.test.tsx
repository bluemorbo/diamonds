import { screen } from '@testing-library/preact';
import { describe, expect, test } from 'vitest';
import { newSession } from '../../src/session/session';
import { button, openSettings, show } from './testHelpers';

describe('start screen', () => {
  test('introduces the game and the bots', () => {
    show(newSession(1));

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Diamonds');
    expect(screen.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual(['Rusty', 'Cog', 'Vector']);
  });

  test('deals 13 cards', async () => {
    const user = show(newSession(1));

    await user.click(button('Deal the cards'));

    expect(screen.getByRole('list', { name: 'Your hand' }).children).toHaveLength(13);
  });

  test('has a switch for faster bots, which is off to begin with', async () => {
    const user = show(newSession(1));
    const fasterBots = screen.getByRole('switch', { name: 'Faster bots' });

    expect(fasterBots).toHaveProperty('checked', false);

    await user.click(fasterBots);

    expect(fasterBots).toHaveProperty('checked', true);
  });

  test('explains what faster bots means', () => {
    show(newSession(1));

    const info = screen.getByRole('button', { name: 'About faster bots' });
    const explanation = document.getElementById(info.getAttribute('aria-describedby') ?? '');

    expect(explanation?.textContent).toMatch(/less time thinking/);
  });

  test('leaves sound and animations to the settings, where they are on to begin with and stay as they are left', async () => {
    const user = show(newSession(1));
    expect(screen.queryByRole('switch', { name: 'Sound' })).toBeNull();

    await openSettings(user);
    expect(screen.getByRole('switch', { name: 'Sound' })).toHaveProperty('checked', true);
    expect(screen.getByRole('switch', { name: 'Animations' })).toHaveProperty('checked', true);

    await user.click(screen.getByRole('switch', { name: 'Animations' }));
    await user.click(button('Done'));
    await user.click(button('Deal the cards'));
    await openSettings(user);

    expect(screen.getByRole('switch', { name: 'Animations' })).toHaveProperty('checked', false);
  });

  test('explains how to play', async () => {
    const user = show(newSession(1));

    await user.click(button('How to play'));

    expect(screen.getByRole('dialog', { name: 'How to play' })).toBeDefined();
  });
});
