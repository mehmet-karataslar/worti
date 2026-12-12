import { Ionicons } from '@expo/vector-icons';
import React, { useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, Radii, Shadows } from '../../theme';
import { HivdaCharacter } from '../character';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export type MascotMood = 'idle' | 'happy' | 'celebrate' | 'listening' | 'encourage';

interface WortiMascotProps {
  mood?: MascotMood;
  speech?: string;
  size?: 'sm' | 'md' | 'lg';
  onPress?: () => void;
}

const SCALE_MAP: Record<'sm' | 'md' | 'lg', number> = {
  sm: 0.72,
  md: 0.92,
  lg: 1.08,
};

export function WortiMascot({
  mood = 'idle',
  speech,
  size = 'md',
  onPress,
}: WortiMascotProps) {
  const tapBounce = useRef(new Animated.Value(1)).current;
  const [waveSignal, setWaveSignal] = useState(0);

  const handlePress = () => {
    tapBounce.setValue(0.86);
    Animated.spring(tapBounce, {
      toValue: 1,
      friction: 4,
      tension: 140,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
    setWaveSignal((n) => n + 1);
    if (onPress) onPress();
  };

  const avatarScale = SCALE_MAP[size];

  const mascotView = (
    <Animated.View
      style={[
        styles.birdWrap,
        { transform: [{ scale: avatarScale }, { scale: tapBounce }] },
      ]}
    >
      {/* The child's own figure: waves hello, blinks, hops when celebrating. */}
      <HivdaCharacter variant="bust" size={76} mood={mood} waveSignal={waveSignal} />

      {/* Optional Listening Headphones Badge */}
      {mood === 'listening' ? (
        <View style={styles.headsetBadge}>
          <Ionicons name="headset" size={14} color={Colors.textOnColor} />
        </View>
      ) : null}

      {/* Celebrate Sparkle Badge */}
      {mood === 'celebrate' ? (
        <View style={styles.celebrateBadge}>
          <Ionicons name="sparkles" size={13} color={Colors.textOnColor} />
        </View>
      ) : null}
    </Animated.View>
  );

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={speech ?? 'Hallo!'}
        disabled={!onPress}
        onPress={handlePress}
        style={styles.mascotBox}
      >
        {mascotView}
      </Pressable>

      {speech ? (
        <Pressable
          accessibilityRole={onPress ? 'button' : undefined}
          disabled={!onPress}
          onPress={handlePress}
          style={({ pressed }) => [styles.speechBubble, pressed && onPress && styles.pressed]}
        >
          <View style={styles.speechTail} />
          <Text style={styles.speechText}>{speech}</Text>
          {onPress ? (
            <Ionicons name="volume-high" size={16} color={Colors.blue} style={styles.speechIcon} />
          ) : null}
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    maxWidth: '100%',
  },
  mascotBox: {
    width: 72,
    height: 74,
    alignItems: 'center',
    justifyContent: 'center',
  },
  birdWrap: {
    width: 68,
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headsetBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.orange,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  celebrateBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.purple,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  speechBubble: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radii.lg,
    borderWidth: 2,
    borderColor: '#D6E8FA',
    ...Shadows.card,
  },
  speechTail: {
    position: 'absolute',
    left: -7,
    width: 12,
    height: 12,
    backgroundColor: Colors.surface,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: '#D6E8FA',
    transform: [{ rotate: '45deg' }],
  },
  speechText: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  speechIcon: {
    marginLeft: 2,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
});
