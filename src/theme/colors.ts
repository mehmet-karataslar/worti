/**
 * Worti brand & UI color palette.
 * Exact 5 signature colors from the visual identity specification,
 * paired with warm off-white surfaces for distraction-free photo presentation.
 */
export const Colors = {
  // Signature Worti palette
  blue: '#5197D5',
  orange: '#E99B45',
  green: '#75AB68',
  purple: '#A68BD0',
  pink: '#DE8293',

  // Surfaces
  background: '#FAF8F5',
  surface: '#FFFFFF',
  surfaceMuted: '#F3EFE9',
  border: '#E6E0D6',

  // Text
  textPrimary: '#1E293B',
  textSecondary: '#5B6779',
  textMuted: '#8B95A5',
  textOnColor: '#FFFFFF',

  // Feedback
  success: '#4EA661',
  successSoft: '#E9F7EC',
  warning: '#E99B45',
  warningSoft: '#FDF3E7',
  heart: '#E05A73',
  heartSoft: '#FDECEF',

  // German article badge colors (visual grammatical cue)
  articleDer: '#5197D5',
  articleDie: '#DE8293',
  articleDas: '#75AB68',
  articleNone: '#A68BD0',
} as const;

export const PALETTE_CYCLE = [
  Colors.blue,
  Colors.orange,
  Colors.green,
  Colors.purple,
  Colors.pink,
] as const;

export function getArticleColor(article: string): string {
  switch (article.trim().toLowerCase()) {
    case 'der':
      return Colors.articleDer;
    case 'die':
      return Colors.articleDie;
    case 'das':
      return Colors.articleDas;
    default:
      return Colors.articleNone;
  }
}
