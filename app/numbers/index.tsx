import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenHeader } from '../../src/components';
import {
  CelebrationBurst,
  PlaygroundBackdrop,
  WortiMascot,
  type MascotMood,
} from '../../src/components/games';
import { TracingCanvas } from '../../src/components/learning';
import { getInstructionAudio, getWordMedia } from '../../src/core/content/repository';
import { getPraisePhrase, normalizeChildName } from '../../src/features/companion';
import {
  COUNTING_ITEMS,
  GERMAN_NUMBERS,
  formatCountPhrase,
  getCountingItemById,
  type CountingItem,
} from '../../src/features/learning';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useAppStore } from '../../src/stores/useAppStore';
import { Colors, Radii, Shadows, Spacing } from '../../src/theme';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

interface CountableFruitTileProps {
  index: number;
  imageSource: number | undefined;
  size: number;
  counted: boolean;
  accentColor: string;
  onTap: () => void;
}

function CountableFruitTile({
  index,
  imageSource,
  size,
  counted,
  accentColor,
  onTap,
}: CountableFruitTileProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (counted) {
      scaleAnim.setValue(0.84);
      Animated.spring(scaleAnim, {
        toValue: 1.06,
        friction: 4,
        tension: 140,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start(() => {
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 5,
          useNativeDriver: USE_NATIVE_DRIVER,
        }).start();
      });
    }
  }, [counted, scaleAnim]);

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${index + 1} zählen`}
        onPress={onTap}
        style={[
          styles.fruitTile,
          {
            width: size,
            height: size,
            borderColor: counted ? accentColor : Colors.border,
            backgroundColor: counted ? '#FFFBEB' : Colors.surface,
          },
        ]}
      >
        {imageSource ? (
          <Image source={imageSource} style={styles.fruitImg} contentFit="contain" transition={120} />
        ) : null}
        <View
          style={[
            styles.countBadge,
            { backgroundColor: counted ? accentColor : Colors.surfaceMuted },
          ]}
        >
          <Text style={[styles.countBadgeText, { color: counted ? '#FFFFFF' : Colors.textSecondary }]}>
            {index + 1}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function NumbersStudioScreen() {
  const layout = useResponsiveLayout();
  const settings = useAppStore((s) => s.settings);
  const playSteps = useAppStore((s) => s.playSteps);
  const stopAudio = useAppStore((s) => s.stopAudio);
  const markGlyphTraced = useAppStore((s) => s.markGlyphTraced);
  const tracedGlyphs = useAppStore((s) => s.settings.tracedGlyphs);
  const childName = normalizeChildName(settings.childName);

  const [maxRange, setMaxRange] = useState<10 | 20>(10);
  const [selectedValue, setSelectedValue] = useState<number>(2);
  const [customItemId, setCustomItemId] = useState<string | null>(null);
  const [countedIndices, setCountedIndices] = useState<number[]>([]);
  const [tab, setTab] = useState<'count' | 'trace'>('count');
  const [isAutoCounting, setIsAutoCounting] = useState(false);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [mascotMood, setMascotMood] = useState<MascotMood>('happy');

  const heroScale = useRef(new Animated.Value(1)).current;
  const autoTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const activeNumber = GERMAN_NUMBERS[selectedValue] ?? GERMAN_NUMBERS[0];
  const activeItem: CountingItem = useMemo(
    () => getCountingItemById(customItemId ?? activeNumber.defaultItemId),
    [customItemId, activeNumber.defaultItemId],
  );

  const fruitMedia = getWordMedia(activeItem.wordId);
  const fruitImg = fruitMedia.thumbnail ?? fruitMedia.image;
  const visibleNumbers = useMemo(
    () => GERMAN_NUMBERS.filter((n) => n.value <= maxRange),
    [maxRange],
  );

  const stopAutoCounter = useCallback(() => {
    if (autoTimerRef.current) {
      clearInterval(autoTimerRef.current);
      autoTimerRef.current = null;
    }
    setIsAutoCounting(false);
  }, []);

  const speakNumberPhrase = useCallback(
    (numValue: number, item: CountingItem) => {
      const phrase = formatCountPhrase(numValue, item);
      const wordGerman = GERMAN_NUMBERS[numValue]?.german ?? String(numValue);
      void playSteps(
        [{ kind: 'speech', text: `${wordGerman}! ${phrase}.` }],
        `num-main:${numValue}:${item.id}`,
      );
    },
    [playSteps],
  );

  useEffect(() => {
    stopAutoCounter();
    setCountedIndices([]);
    setMascotMood('happy');
    heroScale.setValue(0.9);
    Animated.spring(heroScale, {
      toValue: 1,
      friction: 5,
      tension: 130,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
    speakNumberPhrase(selectedValue, activeItem);
  }, [selectedValue, activeItem, heroScale, speakNumberPhrase, stopAutoCounter]);

  useEffect(() => {
    return () => {
      stopAutoCounter();
      stopAudio();
    };
  }, [stopAutoCounter, stopAudio]);

  const handleCountFruitTap = useCallback(
    (idx: number) => {
      if (Platform.OS !== 'web') {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }

      setCountedIndices((prev) => {
        const next = prev.includes(idx) ? prev : [...prev, idx];
        const countSoFar = prev.includes(idx) ? idx + 1 : next.length;
        const stepWord = GERMAN_NUMBERS[countSoFar]?.german ?? String(countSoFar);

        if (!prev.includes(idx) && next.length === selectedValue && selectedValue > 0) {
          setMascotMood('celebrate');
          setBurstTrigger((b) => b + 1);
          void playSteps(
            [
              { kind: 'speech', text: `${stepWord}!` },
              { kind: 'audio', source: getInstructionAudio('chime_success'), rate: 1.0 },
              {
                kind: 'speech',
                text: `${getPraisePhrase(childName)} ${formatCountPhrase(selectedValue, activeItem)}!`,
              },
            ],
            `num-done:${selectedValue}`,
          );
        } else {
          void playSteps([{ kind: 'speech', text: stepWord }], `num-step:${countSoFar}`);
        }
        return next;
      });
    },
    [selectedValue, activeItem, childName, playSteps],
  );

  const startAutoCount = () => {
    if (selectedValue === 0) {
      speakNumberPhrase(0, activeItem);
      return;
    }
    stopAutoCounter();
    setTab('count');
    setCountedIndices([]);
    setIsAutoCounting(true);

    let step = 0;
    autoTimerRef.current = setInterval(() => {
      const currentIdx = step;
      step += 1;
      setCountedIndices((prev) => (prev.includes(currentIdx) ? prev : [...prev, currentIdx]));
      const word = GERMAN_NUMBERS[step]?.german ?? String(step);
      if (step >= selectedValue) {
        stopAutoCounter();
        setMascotMood('celebrate');
        setBurstTrigger((b) => b + 1);
        void playSteps(
          [
            { kind: 'speech', text: `${word}!` },
            { kind: 'audio', source: getInstructionAudio('chime_success'), rate: 1.0 },
            { kind: 'speech', text: formatCountPhrase(selectedValue, activeItem) },
          ],
          `num-auto-end:${selectedValue}`,
        );
      } else {
        void playSteps([{ kind: 'speech', text: word }], `num-auto:${step}`);
      }
    }, 680);
  };

  const countCompleted = selectedValue > 0 && countedIndices.length === selectedValue;
  const tileSize =
    selectedValue <= 4 ? 86 : selectedValue <= 8 ? 72 : selectedValue <= 12 ? 64 : 56;

  const mascotSpeech = countCompleted
    ? `${getPraisePhrase(childName)} ${formatCountPhrase(selectedValue, activeItem)}!`
    : selectedValue === 0
      ? `${childName}, Null bedeutet: der Korb ist ganz leer!`
      : `${childName}, tippe auf die ${activeItem.plural} und zähl bis ${activeNumber.german}!`;

  return (
    <PlaygroundBackdrop variant="meadow">
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <ScreenHeader
          title="Die Zahlen"
          subtitle="Mit Früchten zählen"
          accentColor={Colors.orange}
          maxWidth={layout.narrowMaxWidth}
          rightSlot={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Zahlenbereich wechseln"
              onPress={() => {
                const nextMax = maxRange === 10 ? 20 : 10;
                setMaxRange(nextMax);
                if (selectedValue > nextMax) setSelectedValue(nextMax);
              }}
              style={({ pressed }) => [styles.rangePill, pressed && styles.pressed]}
            >
              <Text style={styles.rangeText}>{maxRange === 10 ? '0–10' : '0–20'}</Text>
              <Ionicons name="swap-horizontal" size={14} color={Colors.orange} />
            </Pressable>
          }
        />

        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { maxWidth: layout.narrowMaxWidth, paddingHorizontal: layout.horizontalPadding },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.mascotWrap}>
            <WortiMascot
              mood={mascotMood}
              size="sm"
              speech={mascotSpeech}
              onPress={() => speakNumberPhrase(selectedValue, activeItem)}
            />
          </View>

          {/* Animated Hero Number Card */}
          <Animated.View
            style={[
              styles.heroCard,
              {
                borderColor: activeNumber.color,
                transform: [{ scale: heroScale }],
              },
            ]}
          >
            <CelebrationBurst trigger={burstTrigger} />

            <View style={styles.heroTopRow}>
              <Pressable
                accessibilityRole="button"
                disabled={selectedValue === 0}
                onPress={() => setSelectedValue((v) => Math.max(0, v - 1))}
                style={[styles.stepBtn, selectedValue === 0 && styles.stepDisabled]}
              >
                <Ionicons name="chevron-back" size={22} color={Colors.textPrimary} />
              </Pressable>

              <View style={styles.numberHeadline}>
                <Text style={[styles.bigDigit, { color: activeNumber.color }]}>
                  {activeNumber.value}
                </Text>
                <View>
                  <Text style={styles.germanNumWord}>{activeNumber.german}</Text>
                  <Text style={styles.fruitPhrase}>
                    {formatCountPhrase(selectedValue, activeItem)}
                  </Text>
                  {settings.showTurkishSubtitle ? (
                    <Text style={styles.turkishSub}>
                      {activeNumber.turkish} ({selectedValue} {activeItem.turkish})
                    </Text>
                  ) : null}
                </View>
              </View>

              <Pressable
                accessibilityRole="button"
                disabled={selectedValue >= maxRange}
                onPress={() => setSelectedValue((v) => Math.min(maxRange, v + 1))}
                style={[styles.stepBtn, selectedValue >= maxRange && styles.stepDisabled]}
              >
                <Ionicons name="chevron-forward" size={22} color={Colors.textPrimary} />
              </Pressable>
            </View>

            {/* Quick Action Buttons */}
            <View style={styles.actionsRow}>
              <Pressable
                onPress={() => speakNumberPhrase(selectedValue, activeItem)}
                style={({ pressed }) => [
                  styles.actionBtn,
                  { backgroundColor: activeNumber.color },
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons name="volume-high" size={18} color="#FFFFFF" />
                <Text style={styles.actionBtnText}>Anhören</Text>
              </Pressable>

              {selectedValue > 0 ? (
                <Pressable
                  onPress={isAutoCounting ? stopAutoCounter : startAutoCount}
                  style={({ pressed }) => [
                    styles.actionBtn,
                    { backgroundColor: isAutoCounting ? Colors.pink : Colors.green },
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons name={isAutoCounting ? 'pause' : 'play'} size={18} color="#FFFFFF" />
                  <Text style={styles.actionBtnText}>
                    {isAutoCounting ? 'Stopp' : 'Alle zählen'}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {/* Zählen / Schreiben Tabs */}
            <View style={styles.modeTabsRow}>
              <Pressable
                onPress={() => setTab('count')}
                style={[
                  styles.modeTab,
                  tab === 'count' && {
                    backgroundColor: activeNumber.color,
                    borderColor: activeNumber.color,
                  },
                ]}
              >
                <Ionicons
                  name="nutrition"
                  size={24}
                  color={tab === 'count' ? '#FFFFFF' : Colors.textPrimary}
                />
                <Text style={[styles.modeTabText, tab === 'count' && styles.modeTabTextActive]}>
                  Zählen
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  stopAutoCounter();
                  setTab('trace');
                }}
                style={[
                  styles.modeTab,
                  tab === 'trace' && {
                    backgroundColor: activeNumber.color,
                    borderColor: activeNumber.color,
                  },
                ]}
              >
                <Ionicons
                  name="pencil"
                  size={24}
                  color={tab === 'trace' ? '#FFFFFF' : Colors.textPrimary}
                />
                <Text style={[styles.modeTabText, tab === 'trace' && styles.modeTabTextActive]}>
                  Schreiben
                </Text>
              </Pressable>
            </View>

            {tab === 'count' ? (
              <View style={styles.visualStage}>
                {selectedValue === 0 ? (
                  <View style={styles.emptyBasketCard}>
                    <Ionicons name="basket-outline" size={56} color={Colors.textMuted} />
                    <Text style={styles.emptyBasketText}>
                      0 — keine {activeItem.plural} im Korb!
                    </Text>
                  </View>
                ) : selectedValue <= 10 ? (
                  <>
                    <View style={styles.fruitsGrid}>
                      {Array.from({ length: selectedValue }).map((_, idx) => (
                        <CountableFruitTile
                          key={`${selectedValue}-${activeItem.id}-${idx}`}
                          index={idx}
                          imageSource={fruitImg}
                          size={tileSize}
                          counted={countedIndices.includes(idx)}
                          accentColor={activeNumber.color}
                          onTap={() => handleCountFruitTap(idx)}
                        />
                      ))}
                    </View>
                    <View style={styles.fingerPill}>
                      <Ionicons name="hand-left" size={14} color={Colors.orange} />
                      <Text style={styles.fingerText}>
                        {countedIndices.length}/{selectedValue} gezählt
                      </Text>
                    </View>
                  </>
                ) : (
                  <View style={styles.tensOnesWrap}>
                    {/* 10-Fruit Group */}
                    <View style={styles.tensGroupBox}>
                      <View style={styles.groupBadge}>
                        <Text style={styles.groupBadgeText}>10</Text>
                      </View>
                      <View style={styles.fruitsGrid}>
                        {Array.from({ length: 10 }).map((_, idx) => (
                          <CountableFruitTile
                            key={`tens-${selectedValue}-${activeItem.id}-${idx}`}
                            index={idx}
                            imageSource={fruitImg}
                            size={tileSize}
                            counted={countedIndices.includes(idx)}
                            accentColor={activeNumber.color}
                            onTap={() => handleCountFruitTap(idx)}
                          />
                        ))}
                      </View>
                    </View>

                    {/* Remaining Ones */}
                    <View style={styles.onesGroupBox}>
                      <View style={[styles.groupBadge, { backgroundColor: Colors.green }]}>
                        <Text style={styles.groupBadgeText}>+ {selectedValue - 10}</Text>
                      </View>
                      <View style={styles.fruitsGrid}>
                        {Array.from({ length: selectedValue - 10 }).map((_, offsetIdx) => {
                          const realIdx = 10 + offsetIdx;
                          return (
                            <CountableFruitTile
                              key={`ones-${selectedValue}-${activeItem.id}-${realIdx}`}
                              index={realIdx}
                              imageSource={fruitImg}
                              size={tileSize}
                              counted={countedIndices.includes(realIdx)}
                              accentColor={activeNumber.color}
                              onTap={() => handleCountFruitTap(realIdx)}
                            />
                          );
                        })}
                      </View>
                    </View>
                  </View>
                )}

                {/* Fruit / Object Switcher Bar */}
                <Text style={styles.switcherHeading}>Frucht oder Tier wechseln</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.switcherRow}
                >
                  {COUNTING_ITEMS.map((item) => {
                    const active = item.id === activeItem.id;
                    const media = getWordMedia(item.wordId);
                    const img = media.thumbnail ?? media.image;
                    return (
                      <Pressable
                        key={item.id}
                        accessibilityRole="button"
                        accessibilityLabel={`${item.germanLabel} wählen`}
                        onPress={() => setCustomItemId(item.id)}
                        style={[
                          styles.switcherChip,
                          active && { borderColor: item.accentColor, backgroundColor: '#FFFBEB' },
                        ]}
                      >
                        {img ? (
                          <Image source={img} style={styles.switcherImg} contentFit="contain" />
                        ) : null}
                        <Text style={[styles.switcherText, active && { fontWeight: '900' }]}>
                          {item.germanLabel}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            ) : (
              <TracingCanvas
                character={String(activeNumber.value)}
                accentColor={activeNumber.color}
                onDemoStart={() => {
                  // Children here cannot read yet: Worti says what happens and what to do.
                  void playSteps(
                    [
                      {
                        kind: 'speech',
                        text: `Die ${activeNumber.german}! Schau mal, so schreibt man sie. Und jetzt du, ${childName}!`,
                      },
                    ],
                    `num-demo:${activeNumber.value}`,
                  );
                }}
                onComplete={() => {
                  void markGlyphTraced(String(activeNumber.value));
                  setMascotMood('celebrate');
                  void playSteps(
                    [
                      { kind: 'audio', source: getInstructionAudio('chime_success'), rate: 1.0 },
                      {
                        kind: 'speech',
                        text: `${getPraisePhrase(childName)} Das ist die ${activeNumber.german}!`,
                      },
                    ],
                    `num-trace:${activeNumber.value}`,
                  );
                }}
              />
            )}
          </Animated.View>

          {/* Chunky Number Selector Grid */}
          <Text style={styles.gridHeading}>Zahl wählen ({maxRange === 10 ? '0–10' : '0–20'})</Text>
          <View style={styles.numbersGrid}>
            {visibleNumbers.map((n) => {
              const active = n.value === selectedValue;
              return (
                <Pressable
                  key={n.value}
                  accessibilityRole="button"
                  accessibilityLabel={n.german}
                  onPress={() => {
                    setCustomItemId(null);
                    setSelectedValue(n.value);
                  }}
                  style={({ pressed }) => [
                    styles.numPillTile,
                    {
                      backgroundColor: active ? n.color : Colors.surface,
                      borderColor: n.color,
                    },
                    active && styles.numPillActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={[styles.numPillDigit, { color: active ? '#FFFFFF' : n.color }]}>
                    {n.value}
                  </Text>
                  {tracedGlyphs?.includes(String(n.value)) ? (
                    <View style={styles.tileStar}>
                      <Ionicons name="star" size={12} color="#FFFFFF" />
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </SafeAreaView>
    </PlaygroundBackdrop>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  rangePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    borderWidth: 1.5,
    borderColor: Colors.orange,
    ...Shadows.card,
  },
  rangeText: {
    fontSize: 13,
    fontWeight: '900',
    color: Colors.orange,
  },
  scrollContent: {
    width: '100%',
    alignSelf: 'center',
    paddingBottom: Spacing.xxl,
    gap: Spacing.sm,
  },
  mascotWrap: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  heroCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.md,
    borderWidth: 3,
    gap: Spacing.sm,
    position: 'relative',
    ...Shadows.floating,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  stepBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDisabled: {
    opacity: 0.3,
  },
  numberHeadline: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  bigDigit: {
    fontSize: 64,
    fontWeight: '900',
    lineHeight: 70,
  },
  germanNumWord: {
    fontSize: 26,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  fruitPhrase: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  turkishSub: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted,
    marginTop: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    ...Shadows.card,
  },
  actionBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modeTabsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 52,
    paddingVertical: 10,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceMuted,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  modeTabText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  modeTabTextActive: {
    color: '#FFFFFF',
  },
  visualStage: {
    gap: 10,
    marginTop: 4,
  },
  emptyBasketCard: {
    backgroundColor: Colors.background,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    alignItems: 'center',
    gap: 8,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: Colors.border,
  },
  emptyBasketText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  fruitsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  fruitTile: {
    borderRadius: Radii.md,
    borderWidth: 2.5,
    padding: 5,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    ...Shadows.card,
  },
  fruitImg: {
    width: '100%',
    height: '100%',
  },
  countBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  countBadgeText: {
    fontSize: 11,
    fontWeight: '900',
  },
  fingerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: 6,
    backgroundColor: '#FFF7E8',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.orange,
  },
  fingerText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  tensOnesWrap: {
    gap: 10,
  },
  tensGroupBox: {
    backgroundColor: '#FFFBEB',
    borderRadius: Radii.lg,
    padding: 10,
    borderWidth: 2,
    borderColor: Colors.orange,
    gap: 8,
  },
  onesGroupBox: {
    backgroundColor: '#EEF9EE',
    borderRadius: Radii.lg,
    padding: 10,
    borderWidth: 2,
    borderColor: Colors.green,
    gap: 8,
  },
  groupBadge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.orange,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  groupBadgeText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  switcherHeading: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 4,
  },
  switcherRow: {
    gap: 8,
    paddingVertical: 2,
  },
  switcherChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.background,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 2,
    borderColor: Colors.border,
  },
  switcherImg: {
    width: 26,
    height: 26,
    borderRadius: 6,
  },
  switcherText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  gridHeading: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: Spacing.xs,
  },
  numbersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  numPillTile: {
    width: 54,
    height: 50,
    borderRadius: Radii.md,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.card,
  },
  tileStar: {
    position: 'absolute',
    top: -7,
    right: -7,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.orange,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  numPillActive: {
    transform: [{ scale: 1.08 }],
  },
  numPillDigit: {
    fontSize: 20,
    fontWeight: '900',
  },
  pressed: {
    transform: [{ scale: 0.95 }],
    opacity: 0.9,
  },
});
