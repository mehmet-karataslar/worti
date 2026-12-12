import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { World } from '../../features/worlds';
import { Colors, Radii, Shadows } from '../../theme';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

type IconName = keyof typeof Ionicons.glyphMap;

interface WorldIslandProps {
  world: World;
  /** 0–3 collected stars, or null for worlds without a vocabulary count. */
  stars: number | null;
  size: number;
  /** Position on the map; staggers the floating so islands don't bob in sync. */
  index: number;
  onPress: () => void;
}

/** One floating island on the adventure map — a big, picture-only button. */
export const WorldIsland = React.memo(function WorldIsland({
  world,
  stars,
  size,
  index,
  onPress,
}: WorldIslandProps) {
  const float = useRef(new Animated.Value(0)).current;
  const press = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const duration = 1900 + (index % 4) * 260;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, {
          toValue: 1,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(float, {
          toValue: 0,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [float, index]);

  const handlePress = () => {
    press.setValue(0.9);
    Animated.spring(press, {
      toValue: 1,
      friction: 4,
      tension: 150,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
    onPress();
  };

  const translateY = float.interpolate({ inputRange: [0, 1], outputRange: [0, -7] });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={world.german}
      onPress={handlePress}
      style={[styles.wrap, { width: size + 60 }]}
    >
      <Animated.View style={{ transform: [{ translateY }, { scale: press }] }}>
        <View
          style={[
            styles.ground,
            { width: size * 0.92, height: size * 0.3, bottom: -size * 0.08, backgroundColor: world.colorDark },
          ]}
        />
        <View
          style={[
            styles.disc,
            { width: size, height: size, borderRadius: size / 2, backgroundColor: world.color },
          ]}
        >
          <View style={[styles.shine, { width: size * 0.5, height: size * 0.5, borderRadius: size * 0.25 }]} />
          <Ionicons
            name={world.decor[0] as IconName}
            size={Math.round(size * 0.2)}
            color="rgba(255,255,255,0.6)"
            style={styles.decorA}
          />
          <Ionicons
            name={world.decor[1] as IconName}
            size={Math.round(size * 0.18)}
            color="rgba(255,255,255,0.6)"
            style={styles.decorB}
          />
          <Ionicons name={world.icon as IconName} size={Math.round(size * 0.46)} color="#FFFFFF" />
        </View>

        {stars !== null ? (
          <View style={styles.starsPill}>
            {[1, 2, 3].map((n) => (
              <Ionicons
                key={n}
                name={stars >= n ? 'star' : 'star-outline'}
                size={15}
                color={stars >= n ? Colors.orange : Colors.textMuted}
              />
            ))}
          </View>
        ) : null}
      </Animated.View>

      <View style={styles.labelPill}>
        <Text style={styles.label} numberOfLines={1}>
          {world.label}
        </Text>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: 10,
  },
  ground: {
    position: 'absolute',
    alignSelf: 'center',
    borderRadius: 999,
    opacity: 0.35,
  },
  disc: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 5,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    ...Shadows.floating,
  },
  shine: {
    position: 'absolute',
    top: -8,
    left: -6,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  decorA: {
    position: 'absolute',
    top: '13%',
    right: '15%',
  },
  decorB: {
    position: 'absolute',
    bottom: '13%',
    left: '14%',
  },
  starsPill: {
    position: 'absolute',
    bottom: -9,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 2,
    backgroundColor: Colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.pill,
    ...Shadows.card,
  },
  labelPill: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    maxWidth: '100%',
    ...Shadows.card,
  },
  label: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
});
