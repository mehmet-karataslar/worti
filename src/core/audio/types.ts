import type { SpeechEngine } from '../../types';

export type PlayStep =
  | {
      kind: 'audio';
      source: number | undefined;
      rate?: number;
    }
  | {
      kind: 'speech';
      text: string;
      fallbackAudio?: number | undefined;
      rate?: number;
    };

export interface IAudioManager {
  playSingle(source: number | undefined, options?: { rate?: number; tag?: string }): Promise<void>;
  playSequence(sources: Array<number | undefined>, options?: { rate?: number; tag?: string }): Promise<void>;
  playSteps(
    steps: PlayStep[],
    options?: { speechEngine?: SpeechEngine; rate?: number; tag?: string },
  ): Promise<void>;
  stopAll(): void;
  subscribe(listener: (activeTag: string | null) => void): () => void;
}
