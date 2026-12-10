import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { PALETTE_CYCLE } from '../../theme';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

interface ParticleSpec {
  id: number;
  dx: number;
  dy: number;
  rotate: string;
  size: number;
  color: string;
  isStar: boolean;
}

interface CelebrationBurstProps {
  trigger: number;
  active?: boolean;
}

const PARTICLE_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

export function CelebrationBurst({ trigger, active = true }: CelebrationBurstProps) {
  const anim = useRef(new Animated.Value(0)).current;

  const particles = useMemo<ParticleSpec[]>(() => {
    return PARTICLE_ANGLES.map((deg, idx) => {
      const rad = (deg * Math.PI) / 180;
      const dist = idx % 2 === 0 ? 128 : 94;
      return {
        id: idx,
        dx: Math.cos(rad) * dist,
        dy: Math.sin(rad) * dist - 14,
        rotate: `${(idx % 2 === 0 ? 1 : -1) * 140}deg`,
        size: idx % 3 === 0 ? 22 : 16,
        color: PALETTE_CYCLE[idx % PALETTE_CYCLE.length],
        isStar: idx % 2 === 0,
      };
    });
  }, []);

  useEffect(() => {
    if (!active || trigger <= 0) return;
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: 850,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [trigger, active, anim]);

  if (!active || trigger <= 0) return null;

  const opacity = anim.interpolate({
    inputRange: [0, 0.15, 0.72, 1],
    outputRange: [0, 1, 1, 0],
  });
  const scale = anim.interpolate({
    inputRange: [0, 0.25, 0.8, 1],
    outputRange: [0.35, 1.15, 1, 0.55],
  });

  return (
    <View style={styles.overlay} pointerEvents="none">
      <View style={styles.anchor}>
        {particles.map((p) => {
          const translateX = anim.interpolate({
            inputRange: [0, 1],
            outputRange: [0, p.dx],
          });
          const translateY = anim.interpolate({
            inputRange: [0, 1],
            outputRange: [0, p.dy],
          });
          const rotate = anim.interpolate({
            inputRange: [0, 1],
            outputRange: ['0deg', p.rotate],
          });

          return (
            <Animated.View
              key={p.id}
              style={[
                styles.particle,
                {
                  opacity,
                  transform: [{ translateX }, { translateY }, { scale }, { rotate }],
                },
              ]}
            >
              {p.isStar ? (
                <Ionicons name="star" size={p.size} color={p.color} />
              ) : (
                <View
                  style={[
                    styles.dot,
                    {
                      width: p.size * 0.75,
                      height: p.size * 0.75,
                      borderRadius: p.size,
                      backgroundColor: p.color,
                    },
                  ]}
                />
              )}
            </Animated.View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 25,
  },
  anchor: {
    width: 1,
    height: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  particle: {
    position: 'absolute',
  },
  dot: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
  },
});
