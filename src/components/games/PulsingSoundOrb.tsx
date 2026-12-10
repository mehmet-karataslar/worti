import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, Radii, Shadows } from '../../theme';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

interface PulsingSoundOrbProps {
  label: string;
  sublabel?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  color: string;
  isPlaying?: boolean;
  onPress: () => void;
  size?: 'md' | 'lg';
}

export function PulsingSoundOrb({
  label,
  sublabel,
  icon = 'volume-high',
  color,
  isPlaying = false,
  onPress,
  size = 'md',
}: PulsingSoundOrbProps) {
  const ringAnim = useRef(new Animated.Value(0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(ringAnim, {
          toValue: 1,
          duration: isPlaying ? 680 : 1450,
          easing: Easing.out(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(ringAnim, {
          toValue: 0,
          duration: isPlaying ? 680 : 1450,
          easing: Easing.in(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [isPlaying, ringAnim]);

  const handlePressIn = () => {
    Animated.spring(pressScale, {
      toValue: 0.95,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressScale, {
      toValue: 1,
      friction: 4,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  const ringScale = ringAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, isPlaying ? 1.1 : 1.04],
  });
  const ringOpacity = ringAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [isPlaying ? 0.42 : 0.22, isPlaying ? 0.08 : 0.04],
  });

  const isLarge = size === 'lg';

  return (
    <Animated.View style={[styles.wrap, { transform: [{ scale: pressScale }] }]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.pulseRing,
          {
            backgroundColor: color,
            opacity: ringOpacity,
            transform: [{ scale: ringScale }],
          },
        ]}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={sublabel ? `${label}. ${sublabel}` : label}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[
          styles.button,
          isLarge && styles.buttonLarge,
          { backgroundColor: color },
        ]}
      >
        <View style={[styles.iconCircle, isLarge && styles.iconCircleLarge]}>
          <Ionicons name={icon} size={isLarge ? 30 : 24} color={color} />
        </View>
        <View style={styles.textCol}>
          <Text style={[styles.label, isLarge && styles.labelLarge]} numberOfLines={2}>
            {label}
          </Text>
          {sublabel ? (
            <Text style={styles.sublabel} numberOfLines={1}>
              {sublabel}
            </Text>
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: '100%',
  },
  pulseRing: {
    position: 'absolute',
    top: -6,
    bottom: -6,
    left: -8,
    right: -8,
    borderRadius: Radii.pill,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: 20,
    borderRadius: Radii.pill,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    maxWidth: '100%',
    ...Shadows.floating,
  },
  buttonLarge: {
    paddingVertical: 14,
    paddingLeft: 14,
    paddingRight: 26,
    gap: 14,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleLarge: {
    width: 54,
    height: 54,
    borderRadius: 27,
  },
  textCol: {
    flexShrink: 1,
  },
  label: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.textOnColor,
  },
  labelLarge: {
    fontSize: 21,
  },
  sublabel: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.92)',
    marginTop: 1,
  },
});
