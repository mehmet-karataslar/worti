import { Asset } from 'expo-asset';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { speakGerman, stopSpeech } from './speechEngine';
import type { IAudioManager, PlayStep } from './types';

class NativeAudioManager implements IAudioManager {
  private currentPlayer: AudioPlayer | null = null;
  private activeTag: string | null = null;
  private listeners = new Set<(activeTag: string | null) => void>();
  private playToken = 0;
  private audioModeReady = false;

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

  private async ensureAudioMode(): Promise<void> {
    if (this.audioModeReady) return;
    try {
      await setAudioModeAsync({
        playsInSilentMode: true,
      });
      this.audioModeReady = true;
    } catch {
      // Ignore audio mode configuration errors on unsupported platforms
    }
  }

  stopAll(): void {
    this.playToken += 1;
    stopSpeech();
    if (this.currentPlayer) {
      try {
        this.currentPlayer.pause();
        this.currentPlayer.remove();
      } catch {
        // Ignore cleanup errors
      }
      this.currentPlayer = null;
    }
    this.notify(null);
  }

  private playOne(source: number, rate: number, token: number): Promise<void> {
    return new Promise((resolve) => {
      if (token !== this.playToken) {
        resolve();
        return;
      }
      void (async () => {
        try {
          await this.ensureAudioMode();
          if (token !== this.playToken) {
            resolve();
            return;
          }
          const asset = Asset.fromModule(source);
          if (!asset.localUri) {
            await asset.downloadAsync();
          }
          const player = createAudioPlayer(asset.localUri ?? source);
          if (rate !== 1.0) {
            player.setPlaybackRate(rate);
          }
          this.currentPlayer = player;
          let finished = false;
          const finish = () => {
            if (finished) return;
            finished = true;
            try {
              sub.remove();
              player.remove();
            } catch {
              // Ignore
            }
            if (this.currentPlayer === player) {
              this.currentPlayer = null;
            }
            resolve();
          };
          const sub = player.addListener('playbackStatusUpdate', (status) => {
            if (status.didJustFinish) finish();
          });
          player.play();
          setTimeout(finish, 8000);
        } catch {
          resolve();
        }
      })();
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
      .filter((s): s is number => typeof s === 'number')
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
        if (typeof step.source === 'number') {
          await this.playOne(step.source, stepRate, token);
        }
      } else {
        let spokeOnDevice = false;
        if (engine === 'device') {
          spokeOnDevice = await speakGerman(step.text, stepRate);
        }
        if (token !== this.playToken) break;
        if (!spokeOnDevice && typeof step.fallbackAudio === 'number') {
          await this.playOne(step.fallbackAudio, stepRate, token);
        }
      }
    }

    if (token === this.playToken) {
      this.notify(null);
    }
  }
}

export const audioManager: IAudioManager = new NativeAudioManager();
