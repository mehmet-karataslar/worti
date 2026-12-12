export const DEFAULT_CHILD_NAME = 'Hivda';

export const MISS_YOU_THRESHOLD_MS = 4 * 60 * 60 * 1000;

export function normalizeChildName(name?: string | null): string {
  const trimmed = name?.trim() ?? '';
  return trimmed.length > 0 ? trimmed : DEFAULT_CHILD_NAME;
}

function pickRandom<T>(items: readonly T[], rng: () => number): T {
  if (items.length === 1) return items[0];
  const raw = rng();
  const safe = Number.isFinite(raw) ? Math.min(0.999999, Math.max(0, raw)) : 0;
  return items[Math.floor(safe * items.length)];
}

export function getWelcomeGreeting(
  name?: string,
  lastActiveAt?: number,
  now: number = Date.now(),
  rng: () => number = Math.random,
): { text: string; isMissYou: boolean } {
  const n = normalizeChildName(name);
  if (typeof lastActiveAt === 'number' && lastActiveAt > 0 && now - lastActiveAt >= MISS_YOU_THRESHOLD_MS) {
    const missLines = [
      `Hallo ${n}! Wo warst du? Ich habe dich vermisst!`,
      `Hallo ${n}! Ich habe dich so vermisst! Lass uns wieder spielen!`,
    ] as const;
    return { text: pickRandom(missLines, rng), isMissYou: true };
  }

  const normalLines = [
    `Hallo ${n}! Los geht's!`,
    `${n}, lass uns zusammen lernen!`,
    `Schön, dass du da bist, ${n}! Was entdecken wir heute?`,
    `Los geht's, ${n}! Bereit für ein Abenteuer?`,
  ] as const;
  return { text: pickRandom(normalLines, rng), isMissYou: false };
}

export function getTapChatLine(name?: string, index: number = 0): string {
  const n = normalizeChildName(name);
  const lines = [
    `${n}, los geht's!`,
    `${n}, lass uns zusammen lernen!`,
    `Ich habe dich vermisst, ${n}! Wo warst du?`,
    `Komm ${n}, lass uns spielen!`,
    `Du bist super, ${n}! Lass uns neue Wörter entdecken!`,
  ] as const;
  const safeIdx = ((Math.floor(index) % lines.length) + lines.length) % lines.length;
  return lines[safeIdx];
}

export function getIdleNudge(name?: string, rng: () => number = Math.random): string {
  const n = normalizeChildName(name);
  const lines = [
    `${n}, bist du noch da? Lass uns zusammen lernen!`,
    `Ich habe dich vermisst, ${n}! Wo warst du?`,
    `Komm ${n}, los geht's! Welches Bild tippen wir an?`,
  ] as const;
  return pickRandom(lines, rng);
}

export function getPraisePhrase(name?: string, rng: () => number = Math.random): string {
  const n = normalizeChildName(name);
  const lines = [
    `Bravo, ${n}!`,
    `Super gemacht, ${n}!`,
    `Geschafft, ${n}!`,
    `Herzlichen Glückwunsch, ${n}!`,
    `Toll gemacht, ${n}!`,
    `Fantastisch, ${n}!`,
    `Richtig, ${n}! Weiter so!`,
  ] as const;
  return pickRandom(lines, rng);
}

export function getTryAgainPhrase(name?: string, rng: () => number = Math.random): string {
  const n = normalizeChildName(name);
  const lines = [
    `Fast, ${n}! Versuch es noch einmal!`,
    `Kein Problem, ${n}! Probier es nochmal!`,
    `Weiter so, ${n}! Gleich schaffst du es!`,
  ] as const;
  return pickRandom(lines, rng);
}

export function getSessionCelebration(
  name?: string,
  rng: () => number = Math.random,
): { title: string; spoken: string } {
  const n = normalizeChildName(name);
  const items = [
    {
      title: `Herzlichen Glückwunsch, ${n}!`,
      spoken: `Herzlichen Glückwunsch, ${n}! Du hast es geschafft!`,
    },
    {
      title: `Geschafft, ${n}!`,
      spoken: `Bravo, ${n}! Super gemacht, du hast es geschafft!`,
    },
    {
      title: `Bravo, ${n}!`,
      spoken: `Bravo, ${n}! Du bist ein richtiger Sternen-Held!`,
    },
  ] as const;
  return pickRandom(items, rng);
}

export function getGamesHubGreeting(name?: string, index: number = 0): string {
  const n = normalizeChildName(name);
  const lines = [
    `Hallo ${n}! Welches Abenteuer spielen wir heute?`,
    `${n}, los geht's! Wähle ein Spiel!`,
    `Komm ${n}, lass uns zusammen spielen und lernen!`,
    `Ich habe dich vermisst, ${n}! Lust auf ein Spiel?`,
  ] as const;
  const safeIdx = ((Math.floor(index) % lines.length) + lines.length) % lines.length;
  return lines[safeIdx];
}

export interface OpeningLine {
  /** What she says (German). */
  text: string;
  /** What her arms do while she says it. */
  gesture: 'wave' | 'open' | 'cheer';
}

/**
 * The little scene on the opening screen: she waves hello, opens her arms
 * (missing the child after a longer break), then cheers to start playing.
 */
export function getOpeningScene(
  name?: string,
  isMissYou: boolean = false,
  rng: () => number = Math.random,
): OpeningLine[] {
  const n = normalizeChildName(name);
  const middle = isMissYou
    ? (['Wo warst du? Ich habe dich vermisst!', 'Ich habe dich so vermisst! Wo warst du denn?'] as const)
    : (['Schön, dass du da bist!', 'Ich freue mich so, dass du da bist!'] as const);
  const last = ['Komm, lass uns spielen!', "Komm mit, los geht's!", 'Komm, wir entdecken etwas Neues!'] as const;
  return [
    { text: `Hallo ${n}!`, gesture: 'wave' },
    { text: pickRandom(middle, rng), gesture: 'open' },
    { text: pickRandom(last, rng), gesture: 'cheer' },
  ];
}
