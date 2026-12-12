import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ColoringTemplate, DrawAction } from '../../features/atelier';
import { Colors, Radii, Shadows, Spacing } from '../../theme';
import { CelebrationBurst } from '../games/CelebrationBurst';
import { HivdaCharacter } from '../character';
import { DrawingSvg } from './DrawingSvg';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

interface PaintFinishModalProps {
  visible: boolean;
  template: ColoringTemplate;
  actions: readonly DrawAction[];
  /** "Ja" — paint another picture. */
  onYes: () => void;
  /** "Nein" — keep the picture and go back to the atelier. */
  onNo: () => void;
}

/**
 * Shown when a picture is finished: a short celebration, the picture itself,
 * and two big spoken picture-buttons so the child can answer without reading.
 */
export function PaintFinishModal({ visible, template, actions, onYes, onNo }: PaintFinishModalProps) {
  const scale = useRef(new Animated.Value(0.85)).current;

  useEffect(() => {
    if (!visible) return;
    scale.setValue(0.82);
    Animated.spring(scale, {
      toValue: 1,
      friction: 5,
      tension: 120,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [visible, scale]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onNo}>
      <View style={styles.backdrop}>
        <CelebrationBurst trigger={visible ? 1 : 0} active={visible} />

        <Animated.View style={[styles.card, { transform: [{ scale }] }]}>
          <View style={styles.starsRow}>
            <Ionicons name="star" size={30} color={Colors.orange} />
            <HivdaCharacter variant="bust" size={92} mood="celebrate" />
            <Ionicons name="star" size={30} color={Colors.orange} />
          </View>

          <View style={styles.frame}>
            <DrawingSvg template={template} size={168} mode="paint" actions={actions} />
          </View>

          <Text style={styles.question}>Noch ein Bild?</Text>

          <View style={styles.buttonsRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ja, noch ein Bild ausmalen"
              onPress={onYes}
              style={({ pressed }) => [styles.answerBtn, styles.yesBtn, pressed && styles.pressed]}
            >
              <Ionicons name="brush" size={38} color="#FFFFFF" />
              <Text style={styles.answerText}>Ja</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Nein, Bild speichern und zurück"
              onPress={onNo}
              style={({ pressed }) => [styles.answerBtn, styles.noBtn, pressed && styles.pressed]}
            >
              <Ionicons name="images" size={38} color="#FFFFFF" />
              <Text style={styles.answerText}>Nein</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(30, 41, 59, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.md,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.lg,
    alignItems: 'center',
    gap: Spacing.sm,
    ...Shadows.floating,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
  },
  frame: {
    borderRadius: Radii.md,
    borderWidth: 4,
    borderColor: '#F3D9A4',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  question: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  buttonsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    width: '100%',
  },
  answerBtn: {
    flex: 1,
    minHeight: 104,
    borderRadius: Radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    ...Shadows.card,
  },
  yesBtn: {
    backgroundColor: Colors.success,
  },
  noBtn: {
    backgroundColor: Colors.blue,
  },
  answerText: {
    fontSize: 24,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  pressed: {
    transform: [{ scale: 0.95 }],
    opacity: 0.9,
  },
});
