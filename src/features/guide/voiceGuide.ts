import type { PlayStep } from '../../core/audio';
import { normalizeChildName } from '../companion';
import { useAppStore } from '../../stores/useAppStore';
import { GuideDirector, type GuidePriority } from './guideDirector';
import type { GuidePool } from './phrases';

const director = new GuideDirector();

function childName(): string {
  return normalizeChildName(useAppStore.getState().settings.childName);
}

/** Next line from a pool with the child's name filled in (does not speak). */
export function guideLine(pool: GuidePool): string {
  return director.pick(pool, childName());
}

interface SayOptions {
  priority?: GuidePriority;
  /** Quiet time required since the last ambient remark. */
  minGapMs?: number;
  tag?: string;
}

/**
 * Speak one line from a pool. Essential lines interrupt whatever is playing
 * (the audio manager never overlaps two sounds); ambient lines are skipped
 * when the child is already hearing something or heard a remark recently.
 * Returns the spoken text, or null when the remark was skipped.
 */
export function sayGuide(pool: GuidePool, options: SayOptions = {}): string | null {
  const store = useAppStore.getState();
  if (options.priority === 'ambient') {
    const busy = store.currentlyPlayingTag !== null;
    if (!director.allowAmbient(busy, options.minGapMs)) return null;
  }
  const text = director.pick(pool, childName());
  void store.speakCompanionLine(text, options.tag ?? `guide:${pool}`);
  return text;
}

/** Speak several pools back to back as one uninterrupted utterance. */
export function sayGuideSequence(pools: GuidePool[], tag = 'guide:sequence'): string[] {
  const name = childName();
  const lines = pools.map((pool) => director.pick(pool, name));
  const steps: PlayStep[] = lines.map((text) => ({ kind: 'speech', text }));
  void useAppStore.getState().playSteps(steps, tag);
  return lines;
}

/**
 * Speak a German word or short sentence, falling back to the bundled
 * recording when the device has no German voice.
 */
export function sayGerman(text: string, fallbackAudio?: number, tag = 'guide:word'): void {
  void useAppStore.getState().playSteps([{ kind: 'speech', text, fallbackAudio }], tag);
}
