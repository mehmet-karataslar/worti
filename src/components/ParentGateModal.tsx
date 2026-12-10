import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, Radii, Shadows, Spacing } from '../theme';

interface ParentGateModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function ParentGateModal({ visible, onClose, onSuccess }: ParentGateModalProps) {
  const [seed, setSeed] = useState(0);
  const [errorMsg, setErrorMsg] = useState(false);

  const challenge = useMemo(() => {
    const a = 4 + ((seed * 3 + 2) % 6);
    const b = 3 + ((seed * 5 + 1) % 6);
    const answer = a + b;
    const rawOptions = [answer, answer + 2, answer - 1, answer + 4];
    const sorted = [...rawOptions].sort((x, y) => ((x + seed) % 7) - ((y + seed) % 7));
    return { a, b, answer, options: sorted };
  }, [seed]);

  const handlePick = (val: number) => {
    if (val === challenge.answer) {
      setErrorMsg(false);
      setSeed((s) => s + 1);
      onSuccess();
    } else {
      setErrorMsg(true);
      setSeed((s) => s + 1);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <Ionicons name="shield-checkmark" size={28} color={Colors.purple} />
          </View>
          <Text style={styles.title}>Elternbereich</Text>
          <Text style={styles.subtitle}>
            Löse diese kleine Aufgabe, um fortzufahren:
          </Text>
          <Text style={styles.equation}>
            {challenge.a} + {challenge.b} = ?
          </Text>

          {errorMsg && (
            <Text style={styles.errorText}>Bitte nochmal versuchen.</Text>
          )}

          <View style={styles.optionsGrid}>
            {challenge.options.map((opt) => (
              <Pressable
                key={opt}
                onPress={() => handlePick(opt)}
                style={({ pressed }) => [styles.optionBtn, pressed && styles.pressed]}
              >
                <Text style={styles.optionText}>{opt}</Text>
              </Pressable>
            ))}
          </View>

          <Pressable onPress={onClose} style={styles.cancelBtn}>
            <Text style={styles.cancelText}>Abbrechen</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.xl,
    alignItems: 'center',
    ...Shadows.floating,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F3EEFA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  subtitle: {
    marginTop: 6,
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  equation: {
    marginTop: Spacing.md,
    marginBottom: Spacing.md,
    fontSize: 32,
    fontWeight: '900',
    color: Colors.purple,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.warning,
    marginBottom: Spacing.sm,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    width: '100%',
    justifyContent: 'center',
  },
  optionBtn: {
    width: '46%',
    minHeight: 52,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
  optionText: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  cancelBtn: {
    marginTop: Spacing.md,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
});
