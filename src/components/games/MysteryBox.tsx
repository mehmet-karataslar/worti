import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, Radii, Shadows, Spacing } from '../../theme';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

interface MysteryBoxProps {
  taps: number;
  maxTaps?: number;
  color?: string;
  onTap: () => void;
}

export function MysteryBox({
  taps,
  maxTaps = 2,
  color = Colors.purple,
  onTap,
}: MysteryBoxProps) {
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const lidLift = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const idleLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(1400),
        Animated.timing(shakeAnim, { toValue: -4, duration: 70, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(shakeAnim, { toValue: 4, duration: 70, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(shakeAnim, { toValue: -3, duration: 70, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(shakeAnim, { toValue: 0, duration: 70, useNativeDriver: USE_NATIVE_DRIVER }),
      ]),
    );
    idleLoop.start();
    return () => idleLoop.stop();
  }, [shakeAnim]);

  useEffect(() => {
    const targetLid = taps > 0 ? -10 * taps : 0;
    Animated.parallel([
      Animated.spring(lidLift, {
        toValue: targetLid,
        friction: 4,
        tension: 120,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.sequence([
        Animated.timing(shakeAnim, { toValue: -10, duration: 55, easing: Easing.linear, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(shakeAnim, { toValue: 10, duration: 60, easing: Easing.linear, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(shakeAnim, { toValue: -7, duration: 55, easing: Easing.linear, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(shakeAnim, { toValue: 0, duration: 55, easing: Easing.linear, useNativeDriver: USE_NATIVE_DRIVER }),
      ]),
      Animated.sequence([
        Animated.spring(pulseAnim, { toValue: 1 + taps * 0.05, friction: 4, useNativeDriver: USE_NATIVE_DRIVER }),
      ]),
    ]).start();
  }, [taps, lidLift, shakeAnim, pulseAnim]);

  const rot = shakeAnim.interpolate({
    inputRange: [-10, 0, 10],
    outputRange: ['-6deg', '0deg', '6deg'],
  });

  const promptText = taps === 0 ? 'Klopf an die Zauber-Kiste!' : 'Noch einmal tippen!';

  return (
    <View style={styles.container}>
      <View style={styles.tapStarsRow}>
        {Array.from({ length: maxTaps }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.tapDot,
              i < taps ? { backgroundColor: Colors.orange, borderColor: '#FFFFFF' } : null,
            ]}
          >
            <Ionicons
              name={i < taps ? 'star' : 'sparkles-outline'}
              size={16}
              color={i < taps ? '#FFFFFF' : Colors.purple}
            />
          </View>
        ))}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${promptText} Öffnen`}
        onPress={onTap}
        style={({ pressed }) => [styles.pressArea, pressed && styles.pressed]}
      >
        <Animated.View
          style={[
            styles.boxGroup,
            {
              transform: [{ scale: pulseAnim }, { rotate: rot }],
            },
          ]}
        >
          {/* Floating Magic Light Rays */}
          {taps > 0 ? (
            <View style={styles.magicGlow}>
              <Ionicons name="sparkles" size={32} color={Colors.orange} />
            </View>
          ) : null}

          {/* Box Lid with Golden Bow */}
          <Animated.View style={[styles.lidWrap, { transform: [{ translateY: lidLift }] }]}>
            <View style={styles.bowRow}>
              <View style={styles.bowLoopLeft} />
              <View style={styles.bowKnot} />
              <View style={styles.bowLoopRight} />
            </View>
            <View style={[styles.lid, { backgroundColor: color }]}>
              <View style={styles.lidRibbon} />
            </View>
          </Animated.View>

          {/* Box Body */}
          <View style={[styles.boxBody, { backgroundColor: color }]}>
            <View style={styles.verticalRibbon} />
            <View style={styles.questionBadge}>
              <Text style={[styles.questionMark, { color }]}>?</Text>
            </View>
          </View>
        </Animated.View>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        onPress={onTap}
        style={({ pressed }) => [
          styles.ctaPill,
          { backgroundColor: color },
          pressed && styles.pressed,
        ]}
      >
        <Ionicons name="hand-left" size={18} color="#FFFFFF" />
        <Text style={styles.ctaText}>{promptText}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  tapStarsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  tapDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: Colors.purple,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.card,
  },
  pressArea: {
    padding: 12,
  },
  boxGroup: {
    width: 210,
    height: 205,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  magicGlow: {
    position: 'absolute',
    top: 4,
    zIndex: 3,
  },
  lidWrap: {
    alignItems: 'center',
    zIndex: 2,
    marginBottom: -4,
  },
  bowRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: -4,
  },
  bowLoopLeft: {
    width: 28,
    height: 22,
    borderRadius: 12,
    borderWidth: 5,
    borderColor: Colors.orange,
    backgroundColor: '#FFE8B8',
    transform: [{ rotate: '-18deg' }],
    marginRight: -6,
  },
  bowLoopRight: {
    width: 28,
    height: 22,
    borderRadius: 12,
    borderWidth: 5,
    borderColor: Colors.orange,
    backgroundColor: '#FFE8B8',
    transform: [{ rotate: '18deg' }],
    marginLeft: -6,
  },
  bowKnot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.orange,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    zIndex: 2,
  },
  lid: {
    width: 204,
    height: 38,
    borderRadius: 14,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    ...Shadows.floating,
  },
  lidRibbon: {
    width: 34,
    height: '100%',
    backgroundColor: Colors.orange,
  },
  boxBody: {
    width: 184,
    height: 142,
    borderRadius: 20,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    ...Shadows.floating,
  },
  verticalRibbon: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 34,
    backgroundColor: Colors.orange,
  },
  questionBadge: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Colors.orange,
    ...Shadows.card,
  },
  questionMark: {
    fontSize: 38,
    fontWeight: '900',
  },
  ctaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: Radii.pill,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    ...Shadows.floating,
  },
  ctaText: {
    fontSize: 17,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.93,
  },
});
