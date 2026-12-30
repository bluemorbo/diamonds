import { readSave, readSettings, writeSave } from './session/save';
import type { Session, Settings } from './session/session';

const KEY = 'diamonds';

// Browsers can refuse to store anything, such as in some private windows. The game carries on without saving.

/** The session from the player's last visit, or null if there isn't one that can be used. */
export const loadSession = (): Session | null => {
  try {
    const text = localStorage.getItem(KEY);

    if (text === null) {
      return null;
    }

    const save = readSave(text);

    if (!save.ok) {
      console.warn(`The saved game is ${save.error}, so it can't be used`);
      return null;
    }

    return save.value;
  } catch (error) {
    console.warn("Saved games can't be read", error);
    return null;
  }
};

/** The settings from the player's last visit. These can be kept even when the rest of the session can't. */
export const loadSettings = (): Partial<Settings> => {
  try {
    return readSettings(localStorage.getItem(KEY) ?? '');
  } catch (error) {
    console.warn("Saved settings can't be read", error);
    return {};
  }
};

export const saveSession = (session: Session): void => {
  try {
    localStorage.setItem(KEY, writeSave(session));
  } catch (error) {
    console.warn("The game can't be saved", error);
  }
};

export const clearSession = (): void => {
  try {
    localStorage.removeItem(KEY);
  } catch (error) {
    console.warn("The saved game can't be cleared", error);
  }
};
