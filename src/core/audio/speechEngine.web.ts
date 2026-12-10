let cachedVoice: SpeechSynthesisVoice | null | undefined = undefined;

async function getVoicesReady(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  const synth = window.speechSynthesis;
  const immediate = synth.getVoices();
  if (immediate.length > 0) return immediate;

  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      synth.removeEventListener?.('voiceschanged', finish);
      resolve(synth.getVoices());
    };
    synth.addEventListener?.('voiceschanged', finish);
    setTimeout(finish, 300);
  });
}

async function resolveGermanWebVoice(): Promise<SpeechSynthesisVoice | null> {
  if (cachedVoice !== undefined) return cachedVoice;
  try {
    const voices = await getVoicesReady();
    const exact = voices.find((v) => v.lang.toLowerCase() === 'de-de');
    const anyDe =
      exact ?? voices.find((v) => v.lang.toLowerCase().startsWith('de'));
    cachedVoice = anyDe ?? null;
  } catch {
    cachedVoice = null;
  }
  return cachedVoice;
}

export async function hasGermanDeviceVoice(): Promise<boolean> {
  const voice = await resolveGermanWebVoice();
  return voice !== null;
}

export async function speakGerman(text: string, rate = 1.0): Promise<boolean> {
  const trimmed = text.trim();
  if (
    !trimmed ||
    typeof window === 'undefined' ||
    !('speechSynthesis' in window) ||
    typeof SpeechSynthesisUtterance === 'undefined'
  ) {
    return false;
  }

  const voice = await resolveGermanWebVoice();
  if (!voice) return false;

  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };

    const timer = setTimeout(() => finish(true), 6000);

    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(trimmed);
      utterance.voice = voice;
      utterance.lang = voice.lang || 'de-DE';
      utterance.rate = rate;
      utterance.onend = () => {
        clearTimeout(timer);
        finish(true);
      };
      utterance.onerror = () => {
        clearTimeout(timer);
        finish(false);
      };
      synth.speak(utterance);
    } catch {
      clearTimeout(timer);
      finish(false);
    }
  });
}

export function stopSpeech(): void {
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // Ignore stop errors
  }
}
