const SECONDS_BETWEEN_RAPS = 0.16;
const RAP_SECONDS = 0.12;

/** One rap on wood: a short, low note that drops in pitch and dies away quickly. */
const rap = (context: AudioContext, start: number): void => {
  const end = start + RAP_SECONDS;
  const note = new OscillatorNode(context, { type: 'triangle' });
  const volume = new GainNode(context);

  note.frequency.setValueAtTime(240, start);
  note.frequency.exponentialRampToValueAtTime(80, end);
  volume.gain.setValueAtTime(0.6, start);
  volume.gain.exponentialRampToValueAtTime(0.001, end);

  note.connect(volume).connect(context.destination);
  note.start(start);
  note.stop(end);
};

const prepareKnock = (context: AudioContext): (() => void) => {
  // Browsers keep a page silent until the player first clicks, taps or presses a key.
  const allowSound = (): void => {
    context.resume().catch((error: unknown) => {
      console.warn('Sound is not available', error);
    });
  };

  document.addEventListener('click', allowSound);
  document.addEventListener('keydown', allowSound);

  return () => {
    // Without this, knocks made while the page is silent would all play at once later.
    if (context.state !== 'running') {
      return;
    }

    // Read once, because the clock can move on between the two raps.
    const now = context.currentTime;

    rap(context, now);
    rap(context, now + SECONDS_BETWEEN_RAPS);
  };
};

/**
 * Prepares the sound of two raps on the table, made by the browser so there is no file to download.
 * If the browser has no sound, knocks are silent.
 */
export const createKnockSound = (): (() => void) => {
  try {
    return prepareKnock(new AudioContext());
  } catch (error) {
    console.warn('Sound is not available', error);
    return () => undefined;
  }
};
