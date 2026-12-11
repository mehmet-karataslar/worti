import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export type PlaygroundVariant = 'sky' | 'sunset' | 'meadow' | 'magic';

const THEME_PALETTES: Record<
  PlaygroundVariant,
  { sky: string; hillBack: string; hillFront: string; accentDot: string }
> = {
  sky: {
    sky: '#EBF6FF',
    hillBack: '#CFEFD4',
    hillFront: '#BCE6C2',
    accentDot: '#FFE08A',
  },
  sunset: {
    sky: '#FFF4E6',
    hillBack: '#FCE0BA',
    hillFront: '#F8CFA0',
    accentDot: '#FFBED0',
  },
  meadow: {
    sky: '#EEF9EE',
    hillBack: '#C9EBBE',
    hillFront: '#B4DFAA',
    accentDot: '#BAE2FF',
  },
  magic: {
    sky: '#F4EEFF',
    hillBack: '#E2D4FB',
    hillFront: '#D3C0F7',
    accentDot: '#FFE099',
  },
};

interface PlaygroundBackdropProps {
  variant?: PlaygroundVariant;
  children: React.ReactNode;
}

export function PlaygroundBackdrop({ variant = 'sky', children }: PlaygroundBackdropProps) {
  const cloudDrift = useRef(new Animated.Value(0)).current;
  const sparkleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const cloudLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(cloudDrift, {
          toValue: 1,
          duration: 14000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(cloudDrift, {
          toValue: 0,
          duration: 14000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );
    const sparkleLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(sparkleAnim, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(sparkleAnim, {
          toValue: 0,
          duration: 2400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );

    cloudLoop.start();
    sparkleLoop.start();
    return () => {
      cloudLoop.stop();
      sparkleLoop.stop();
    };
  }, [cloudDrift, sparkleAnim]);

  const palette = THEME_PALETTES[variant];

  const cloud1X = cloudDrift.interpolate({
    inputRange: [0, 1],
    outputRange: [-18, 36],
  });
  const cloud2X = cloudDrift.interpolate({
    inputRange: [0, 1],
    outputRange: [24, -28],
  });
  const dotY = sparkleAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -10],
  });
  const dotOpacity = sparkleAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.45, 0.9, 0.45],
  });

  return (
    <View style={[styles.root, { backgroundColor: palette.sky }]}>
      {/* Decorative Animated Storybook Sky Layer */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {/* Sun / Glow Disc */}
        <View style={[styles.sunGlow, { backgroundColor: palette.accentDot }]} />

        {/* Cloud 1 */}
        <Animated.View style={[styles.cloudWrap1, { transform: [{ translateX: cloud1X }] }]}>
          <View style={styles.cloudMain} />
          <View style={styles.cloudPuffLeft} />
          <View style={styles.cloudPuffRight} />
        </Animated.View>

        {/* Cloud 2 */}
        <Animated.View style={[styles.cloudWrap2, { transform: [{ translateX: cloud2X }] }]}>
          <View style={styles.cloudMainSmall} />
          <View style={styles.cloudPuffSmall} />
        </Animated.View>

        {/* Floating Pastel Sparkle Dots */}
        <Animated.View
          style={[
            styles.sparkleDot,
            { top: '26%', left: '10%', backgroundColor: palette.accentDot, opacity: dotOpacity, transform: [{ translateY: dotY }] },
          ]}
        />
        <Animated.View
          style={[
            styles.sparkleDotLarge,
            { top: '34%', right: '11%', backgroundColor: '#FFFFFF', opacity: dotOpacity, transform: [{ translateY: dotY }] },
          ]}
        />

        {/* Rolling Storybook Hills at Bottom */}
        <View style={[styles.hillBack, { backgroundColor: palette.hillBack }]} />
        <View style={[styles.hillFront, { backgroundColor: palette.hillFront }]} />
      </View>

      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    zIndex: 2,
  },
  sunGlow: {
    position: 'absolute',
    top: -36,
    right: -28,
    width: 150,
    height: 150,
    borderRadius: 75,
    opacity: 0.45,
  },
  cloudWrap1: {
    position: 'absolute',
    top: 38,
    left: 24,
    width: 110,
    height: 44,
    opacity: 0.85,
  },
  cloudMain: {
    position: 'absolute',
    bottom: 0,
    left: 10,
    width: 90,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
  },
  cloudPuffLeft: {
    position: 'absolute',
    bottom: 10,
    left: 20,
    width: 38,
    height: 34,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
  },
  cloudPuffRight: {
    position: 'absolute',
    bottom: 8,
    right: 18,
    width: 44,
    height: 38,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
  },
  cloudWrap2: {
    position: 'absolute',
    top: 84,
    right: 26,
    width: 84,
    height: 36,
    opacity: 0.72,
  },
  cloudMainSmall: {
    position: 'absolute',
    bottom: 0,
    left: 6,
    width: 72,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
  },
  cloudPuffSmall: {
    position: 'absolute',
    bottom: 8,
    left: 22,
    width: 36,
    height: 30,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
  },
  sparkleDot: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  sparkleDotLarge: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  hillBack: {
    position: 'absolute',
    bottom: -90,
    left: -60,
    right: '15%',
    height: 190,
    borderTopLeftRadius: 240,
    borderTopRightRadius: 280,
    opacity: 0.72,
  },
  hillFront: {
    position: 'absolute',
    bottom: -105,
    left: '12%',
    right: -70,
    height: 180,
    borderTopLeftRadius: 280,
    borderTopRightRadius: 220,
    opacity: 0.85,
  },
});
