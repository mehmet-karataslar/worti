import { Asset } from 'expo-asset';
import { speakGerman, stopSpeech } from './speechEngine';
import type { IAudioManager, PlayStep } from './types';

function resolveWebAudioUri(source: number | string | { uri?: string; default?: string }): string | null {
  if (typeof source === 'string') return source;
  if (typeof source === 'object' && source !== null) {
    return source.uri ?? source.default ?? null;
  }
  try {
    const asset = Asset.fromModule(source);
    return asset.uri || asset.localUri || null;
  } catch {
    return null;
  }
}

class WebAudioManager implements IAudioManager {
  private currentEl: HTMLAudioElement | null = null;
  private activeTag: string | null = null;
  private listeners = new Set<(activeTag: string | null) => void>();
  private playToken = 0;

  private notify(tag: string | null): void {
    this.activeTag = tag;
    for (const cb of this.listeners) cb(tag);
  }

  subscribe(listener: (activeTag: string | null) => void): () => void {
    this.listeners.add(listener);
    listener(this.activeTag);
    return () => {
      this.listeners.delete(listener);
    };
  }

  stopAll(): void {
    this.playToken += 1;
    stopSpeech();
    if (this.currentEl) {
      try {
        this.currentEl.pause();
        this.currentEl.src = '';
      } catch {
        // Ignore cleanup errors
      }
      this.currentEl = null;
    }
    this.notify(null);
  }

  private playOne(source: number, rate: number, token: number): Promise<void> {
    return new Promise((resolve) => {
      if (token !== this.playToken || typeof Audio === 'undefined') {
        resolve();
        return;
      }
      const uri = resolveWebAudioUri(source);
      if (!uri) {
        resolve();
        return;
      }

      const audio = new Audio(uri);
      audio.playbackRate = rate;
      this.currentEl = audio;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        audio.onended = null;
        audio.onerror = null;
        if (this.currentEl === audio) {
          this.currentEl = null;
        }
        resolve();
      };
      audio.onended = finish;
      audio.onerror = finish;
      setTimeout(finish, 8000);

      audio.play().catch(() => {
        finish();
      });
    });
  }

  async playSingle(
    source: number | undefined,
    options?: { rate?: number; tag?: string },
  ): Promise<void> {
    await this.playSequence([source], options);
  }

  async playSequence(
    sources: Array<number | undefined>,
    options?: { rate?: number; tag?: string },
  ): Promise<void> {
    const steps: PlayStep[] = sources
      .filter((s): s is number => s !== undefined && s !== null)
      .map((source) => ({ kind: 'audio', source, rate: options?.rate }));
    await this.playSteps(steps, { rate: options?.rate, tag: options?.tag });
  }

  async playSteps(
    steps: PlayStep[],
    options?: { speechEngine?: 'device' | 'bundled'; rate?: number; tag?: string },
  ): Promise<void> {
    this.stopAll();
    if (steps.length === 0) return;

    const token = this.playToken;
    const defaultRate = options?.rate ?? 1.0;
    const engine = options?.speechEngine ?? 'device';
    this.notify(options?.tag ?? 'playing');

    for (const step of steps) {
      if (token !== this.playToken) break;
      const stepRate = step.rate ?? defaultRate;
      if (step.kind === 'audio') {
        if (step.source !== undefined && step.source !== null) {
          await this.playOne(step.source, stepRate, token);
        }
      } else {
        let spokeOnDevice = false;
        if (engine === 'device') {
          spokeOnDevice = await speakGerman(step.text, stepRate);
        }
        if (token !== this.playToken) break;
        if (!spokeOnDevice && step.fallbackAudio !== undefined && step.fallbackAudio !== null) {
          await this.playOne(step.fallbackAudio, stepRate, token);
        }
      }
    }

    if (token === this.playToken) {
      this.notify(null);
    }
  }
}

export const audioManager: IAudioManager = new WebAudioManager();
