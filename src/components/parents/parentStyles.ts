import { StyleSheet } from 'react-native';
import { Colors, Radii, Shadows, Spacing } from '../../theme';

/** Shared look of the parents' area (report, settings, app). */
export const parentStyles = StyleSheet.create({
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: Spacing.xs,
  },
  sectionHint: {
    marginTop: -8,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.textSecondary,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    gap: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  rowSub: {
    marginTop: 2,
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  muted: {
    fontSize: 13,
    lineHeight: 18,
    color: Colors.textSecondary,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 50,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: Radii.md,
    backgroundColor: Colors.blue,
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.textOnColor,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceMuted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  track: {
    height: 10,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceMuted,
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    borderRadius: Radii.pill,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceMuted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  chipSub: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  iconBubble: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
