import * as Speech from 'expo-speech';

let cachedGermanVoiceId: string | null | undefined = undefined;

async function resolveGermanVoiceId(): Promise<string | null> {
  if (cachedGermanVoiceId !== undefined) return cachedGermanVoiceId;
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    const exact = voices.find((v) => v.language.toLowerCase() === 'de-de');
    const anyDe =
      exact ?? voices.find((v) => v.language.toLowerCase().startsWith('de'));
    cachedGermanVoiceId = anyDe?.identifier ?? null;
  } catch {
    cachedGermanVoiceId = null;
  }
  return cachedGermanVoiceId;
}

export async function hasGermanDeviceVoice(): Promise<boolean> {
  const voiceId = await resolveGermanVoiceId();
  return voiceId !== null;
}

export async function speakGerman(text: string, rate = 1.0): Promise<boolean> {
  const trimmed = text.trim();
  if (!trimmed) return false;
  const voiceId = await resolveGermanVoiceId();
  if (!voiceId) return false;

  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };

    const timer = setTimeout(() => finish(true), 6000);

    try {
      Speech.speak(trimmed, {
        language: 'de-DE',
        voice: voiceId,
        rate,
        pitch: 1.0,
        onDone: () => {
          clearTimeout(timer);
          finish(true);
        },
        onStopped: () => {
          clearTimeout(timer);
          finish(true);
        },
        onError: () => {
          clearTimeout(timer);
          finish(false);
        },
      });
    } catch {
      clearTimeout(timer);
      finish(false);
    }
  });
}

export function stopSpeech(): void {
  try {
    void Speech.stop();
  } catch {
    // Ignore stop errors
  }
}
