import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, Radii, Shadows } from '../../theme';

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
  const bobY = useRef(new Animated.Value(0)).current;
  const wingTilt = useRef(new Animated.Value(0)).current;
  const blinkScaleY = useRef(new Animated.Value(1)).current;
  const tapBounce = useRef(new Animated.Value(1)).current;

  // Breathing bob & mood motion
  useEffect(() => {
    let bobLoop: Animated.CompositeAnimation;
    let wingLoop: Animated.CompositeAnimation;

    if (mood === 'celebrate' || mood === 'happy') {
      bobLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(bobY, {
            toValue: mood === 'celebrate' ? -11 : -6,
            duration: mood === 'celebrate' ? 280 : 420,
            easing: Easing.out(Easing.quad),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(bobY, {
            toValue: 0,
            duration: mood === 'celebrate' ? 280 : 420,
            easing: Easing.in(Easing.quad),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
      );
      wingLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(wingTilt, {
            toValue: 1,
            duration: 240,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(wingTilt, {
            toValue: 0,
            duration: 240,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
      );
    } else {
      bobLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(bobY, {
            toValue: -4,
            duration: 1300,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(bobY, {
            toValue: 0,
            duration: 1300,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
      );
      wingLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(wingTilt, {
            toValue: 0.45,
            duration: 900,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(wingTilt, {
            toValue: 0,
            duration: 900,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
      );
    }

    bobLoop.start();
    wingLoop.start();
    return () => {
      bobLoop.stop();
      wingLoop.stop();
    };
  }, [mood, bobY, wingTilt]);

  // Periodic cute eye blink
  useEffect(() => {
    const blinkLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(2600),
        Animated.timing(blinkScaleY, {
          toValue: 0.1,
          duration: 75,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(blinkScaleY, {
          toValue: 1,
          duration: 90,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );
    blinkLoop.start();
    return () => blinkLoop.stop();
  }, [blinkScaleY]);

  const handlePress = () => {
    tapBounce.setValue(0.86);
    Animated.spring(tapBounce, {
      toValue: 1,
      friction: 4,
      tension: 140,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
    if (onPress) onPress();
  };

  const leftWingRot = wingTilt.interpolate({
    inputRange: [0, 1],
    outputRange: ['10deg', '-26deg'],
  });
  const rightWingRot = wingTilt.interpolate({
    inputRange: [0, 1],
    outputRange: ['-10deg', '26deg'],
  });
  const bodyTilt =
    mood === 'listening' ? '-5deg' : mood === 'encourage' ? '4deg' : '0deg';

  const avatarScale = SCALE_MAP[size];

  const mascotView = (
    <Animated.View
      style={[
        styles.birdWrap,
        {
          transform: [
            { scale: avatarScale },
            { translateY: bobY },
            { rotate: bodyTilt },
            { scale: tapBounce },
          ],
        },
      ]}
    >
      {/* Cute Owl Ear Tufts */}
      <View style={styles.tuftLeft} />
      <View style={styles.tuftRight} />

      {/* Left & Right Wings */}
      <Animated.View
        style={[styles.wing, styles.wingLeft, { transform: [{ rotate: leftWingRot }] }]}
      />
      <Animated.View
        style={[styles.wing, styles.wingRight, { transform: [{ rotate: rightWingRot }] }]}
      />

      {/* Round Body */}
      <View style={styles.body}>
        {/* Cream Belly */}
        <View style={styles.belly} />

        {/* Expressive Blinking Eyes */}
        <View style={styles.eyesRow}>
          <Animated.View style={[styles.eyeWhite, { transform: [{ scaleY: blinkScaleY }] }]}>
            <View style={styles.pupil}>
              <View style={styles.eyeSpark} />
            </View>
          </Animated.View>
          <Animated.View style={[styles.eyeWhite, { transform: [{ scaleY: blinkScaleY }] }]}>
            <View style={styles.pupil}>
              <View style={styles.eyeSpark} />
            </View>
          </Animated.View>
        </View>

        {/* Rosy Cheeks & Orange Beak */}
        <View style={styles.faceBottom}>
          <View style={styles.cheek} />
          <View style={styles.beak} />
          <View style={styles.cheek} />
        </View>
      </View>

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
        accessibilityLabel={speech ? `Worti sagt: ${speech}` : 'Worti Maskottchen'}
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
  tuftLeft: {
    position: 'absolute',
    top: 2,
    left: 14,
    width: 14,
    height: 14,
    borderRadius: 4,
    backgroundColor: '#3A7EC2',
    transform: [{ rotate: '-20deg' }],
  },
  tuftRight: {
    position: 'absolute',
    top: 2,
    right: 14,
    width: 14,
    height: 14,
    borderRadius: 4,
    backgroundColor: '#3A7EC2',
    transform: [{ rotate: '20deg' }],
  },
  wing: {
    position: 'absolute',
    top: 26,
    width: 16,
    height: 28,
    borderRadius: 10,
    backgroundColor: '#3A7EC2',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  wingLeft: {
    left: 0,
  },
  wingRight: {
    right: 0,
  },
  body: {
    width: 56,
    height: 58,
    borderRadius: 28,
    backgroundColor: Colors.blue,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    ...Shadows.card,
  },
  belly: {
    position: 'absolute',
    bottom: -6,
    width: 36,
    height: 30,
    borderRadius: 18,
    backgroundColor: '#FFF7E8',
  },
  eyesRow: {
    flexDirection: 'row',
    gap: 5,
    marginTop: 2,
  },
  eyeWhite: {
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pupil: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#1E293B',
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    padding: 1.5,
  },
  eyeSpark: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },
  faceBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  cheek: {
    width: 8,
    height: 5,
    borderRadius: 4,
    backgroundColor: Colors.pink,
    opacity: 0.75,
  },
  beak: {
    width: 10,
    height: 9,
    borderRadius: 4,
    backgroundColor: Colors.orange,
    transform: [{ rotate: '45deg' }],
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
