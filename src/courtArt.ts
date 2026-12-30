// Vite turns these into the addresses of the files. The styles use the same ones.
const PICTURES = Object.values(
  import.meta.glob<string>('./courts/*.svg', { eager: true, query: '?url', import: 'default' }),
);

/** The same as for the illustrated cards in styles.css. Any smaller, and the detail in the pictures is lost. */
const LARGE_SCREEN = '(min-width: 960px) and (min-height: 600px), (min-width: 700px) and (min-height: 700px)';

const download = async (address: string): Promise<void> => {
  const picture = new Image();

  picture.setAttribute('src', address);
  await picture.decode();
};

/**
 * Downloads the pictures of the Jacks, Queens and Kings, then calls `show`. Screens that are too small for them
 * download nothing, unless they become larger.
 */
export const whenCourtArtIsReady = (show: () => void): void => {
  const downloadAll = async (): Promise<void> => {
    try {
      await Promise.all(PICTURES.map((address) => download(address)));
      show();
    } catch (error) {
      console.warn("The illustrated cards can't be shown", error);
    }
  };

  const largeScreen = matchMedia(LARGE_SCREEN);

  if (largeScreen.matches) {
    void downloadAll();
    return;
  }

  largeScreen.addEventListener('change', () => void downloadAll(), { once: true });
};
