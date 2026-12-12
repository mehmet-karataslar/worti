import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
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
import { getInstructionAudio } from '../../src/core/content/repository';
import { getPraisePhrase, normalizeChildName } from '../../src/features/companion';
import {
  GERMAN_MONTHS,
  GERMAN_SEASONS,
  GERMAN_WEEKDAYS,
  GERMAN_WEEK_CONCEPTS,
  getSeasonById,
  getTodayCalendarInfo,
  type MonthEntry,
  type SeasonId,
  type WeekdayEntry,
} from '../../src/features/learning';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useAppStore } from '../../src/stores/useAppStore';
import { Colors, Radii, Shadows, Spacing } from '../../src/theme';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
type CalendarTab = 'days' | 'weeks' | 'months';

export default function CalendarStudioScreen() {
  const layout = useResponsiveLayout();
  const settings = useAppStore((s) => s.settings);
  const playSteps = useAppStore((s) => s.playSteps);
  const speakCompanionLine = useAppStore((s) => s.speakCompanionLine);
  const stopAudio = useAppStore((s) => s.stopAudio);

  const childName = normalizeChildName(settings.childName);
  const todayInfo = useMemo(() => getTodayCalendarInfo(new Date()), []);

  const [tab, setTab] = useState<CalendarTab>('days');
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(() =>
    Math.max(0, GERMAN_WEEKDAYS.findIndex((d) => d.id === todayInfo.weekday.id)),
  );
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number>(() =>
    Math.max(0, GERMAN_MONTHS.findIndex((m) => m.id === todayInfo.month.id)),
  );
  const [seasonFilter, setSeasonFilter] = useState<SeasonId | 'all'>('all');
  const [weekBeadsLit, setWeekBeadsLit] = useState<number[]>([]);
  const [isAutoTouring, setIsAutoTouring] = useState(false);
  const [mascotMood, setMascotMood] = useState<MascotMood>('happy');
  const [burstTrigger, setBurstTrigger] = useState(0);

  const heroBounce = useRef(new Animated.Value(1)).current;
  const activeDay = GERMAN_WEEKDAYS[selectedDayIdx] ?? GERMAN_WEEKDAYS[0];
  const activeMonth = GERMAN_MONTHS[selectedMonthIdx] ?? GERMAN_MONTHS[0];
  const activeSeason = getSeasonById(activeMonth.seasonId);

  const animateHero = useCallback(() => {
    heroBounce.setValue(0.92);
    Animated.spring(heroBounce, {
      toValue: 1,
      friction: 5,
      tension: 130,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [heroBounce]);

  const speakDay = useCallback(
    (day: WeekdayEntry) => {
      void playSteps([{ kind: 'speech', text: day.spokenLine }], `cal-day:${day.id}`);
    },
    [playSteps],
  );

  const speakMonth = useCallback(
    (month: MonthEntry) => {
      void playSteps([{ kind: 'speech', text: month.spokenLine }], `cal-month:${month.id}`);
    },
    [playSteps],
  );

  useEffect(() => {
    if (tab === 'days') {
      animateHero();
      speakDay(activeDay);
    }
  }, [tab, activeDay, animateHero, speakDay]);

  useEffect(() => {
    if (tab === 'months') {
      animateHero();
      speakMonth(activeMonth);
    }
  }, [tab, activeMonth, animateHero, speakMonth]);

  useEffect(() => {
    if (tab === 'weeks') {
      void speakCompanionLine(
        `${childName}, eine Woche hat sieben Tage! Tippe alle Tage an!`,
        'cal-weeks-intro',
      );
    }
  }, [tab, childName, speakCompanionLine]);

  useEffect(() => {
    return () => stopAudio();
  }, [stopAudio]);

  // Auto-play tour for days or months
  useEffect(() => {
    if (!isAutoTouring) return;
    const timer = setInterval(() => {
      if (tab === 'days') {
        setSelectedDayIdx((prev) => {
          if (prev + 1 >= GERMAN_WEEKDAYS.length) {
            setIsAutoTouring(false);
            setMascotMood('celebrate');
            setBurstTrigger((b) => b + 1);
            void playSteps(
              [
                { kind: 'audio', source: getInstructionAudio('chime_success'), rate: 1.0 },
                { kind: 'speech', text: `${getPraisePhrase(childName)} Das waren alle sieben Tage!` },
              ],
              'cal-days-done',
            );
            return prev;
          }
          return prev + 1;
        });
      } else if (tab === 'months') {
        setSelectedMonthIdx((prev) => {
          if (prev + 1 >= GERMAN_MONTHS.length) {
            setIsAutoTouring(false);
            setMascotMood('celebrate');
            setBurstTrigger((b) => b + 1);
            void playSteps(
              [
                { kind: 'audio', source: getInstructionAudio('chime_success'), rate: 1.0 },
                { kind: 'speech', text: `${getPraisePhrase(childName)} Das waren alle zwölf Monate!` },
              ],
              'cal-months-done',
            );
            return prev;
          }
          return prev + 1;
        });
      }
    }, 2700);
    return () => clearInterval(timer);
  }, [isAutoTouring, tab, childName, playSteps]);

  const handleSelectTab = (next: CalendarTab) => {
    setIsAutoTouring(false);
    setMascotMood('happy');
    setTab(next);
  };

  const handleWeekBeadPress = (day: WeekdayEntry, idx: number) => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    const alreadyLit = weekBeadsLit.includes(idx);
    const nextLit = alreadyLit ? weekBeadsLit : [...weekBeadsLit, idx];
    setWeekBeadsLit(nextLit);

    if (!alreadyLit && nextLit.length === 7) {
      setMascotMood('celebrate');
      setBurstTrigger((b) => b + 1);
      void playSteps(
        [
          { kind: 'speech', text: `${day.german}, Tag ${day.germanOrdinalWord}!` },
          { kind: 'audio', source: getInstructionAudio('chime_success'), rate: 1.0 },
          { kind: 'speech', text: `Geschafft, ${childName}! Eine Woche hat sieben Tage!` },
        ],
        'cal-week-complete',
      );
    } else {
      setMascotMood('happy');
      void playSteps(
        [{ kind: 'speech', text: `${day.german}! Tag ${day.germanOrdinalWord}!` }],
        `cal-bead:${day.id}`,
      );
    }
  };

  const filteredMonths = useMemo(() => {
    if (seasonFilter === 'all') return GERMAN_MONTHS;
    return GERMAN_MONTHS.filter((m) => m.seasonId === seasonFilter);
  }, [seasonFilter]);

  const shellWidth = layout.isDesktop ? 1040 : layout.containerMaxWidth;

  const mascotSpeech =
    tab === 'days'
      ? `Hallo ${childName}! Heute ist ${todayInfo.weekday.german}!`
      : tab === 'weeks'
        ? `${childName}, lass uns eine ganze Woche zählen!`
        : `${childName}, wir sind im Monat ${todayInfo.month.german}!`;

  return (
    <PlaygroundBackdrop variant="meadow">
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <CelebrationBurst trigger={burstTrigger} />

        <ScreenHeader
          title="Tage, Wochen & Monate"
          subtitle={`Für ${childName} • Kalender auf Deutsch`}
          accentColor={Colors.green}
          maxWidth={shellWidth}
        />

        {/* Top 3 Segmented Tabs */}
        <View style={[styles.topControls, { maxWidth: shellWidth, paddingHorizontal: layout.horizontalPadding }]}>
          <View style={styles.tabRow}>
            {[
              { id: 'days' as const, label: 'Tage', icon: 'today' as const, color: Colors.blue },
              { id: 'weeks' as const, label: 'Wochen', icon: 'calendar-number' as const, color: Colors.purple },
              { id: 'months' as const, label: 'Monate', icon: 'calendar' as const, color: Colors.green },
            ].map((item) => {
              const active = tab === item.id;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  onPress={() => handleSelectTab(item.id)}
                  style={({ pressed }) => [
                    styles.tabBtn,
                    active && { backgroundColor: item.color, borderColor: item.color },
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons name={item.icon} size={17} color={active ? '#FFFFFF' : item.color} />
                  <Text style={[styles.tabText, active && styles.tabTextActive]}>{item.label}</Text>
                </Pressable>
              );
            })}
          </View>

          {tab !== 'weeks' ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setIsAutoTouring((prev) => {
                  const next = !prev;
                  if (next) {
                    if (tab === 'days') setSelectedDayIdx(0);
                    if (tab === 'months') setSelectedMonthIdx(0);
                    setMascotMood('celebrate');
                  }
                  return next;
                });
              }}
              style={({ pressed }) => [
                styles.autoBtn,
                isAutoTouring && styles.autoBtnActive,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name={isAutoTouring ? 'stop' : 'play'} size={16} color="#FFFFFF" />
              <Text style={styles.autoBtnText}>
                {isAutoTouring ? 'Stopp' : tab === 'days' ? 'Alle 7 Tage' : 'Alle 12 Monate'}
              </Text>
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            { maxWidth: shellWidth, paddingHorizontal: layout.horizontalPadding },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <WortiMascot
            mood={mascotMood}
            size="sm"
            speech={mascotSpeech}
            onPress={() => {
              setMascotMood('celebrate');
              void speakCompanionLine(mascotSpeech, 'cal-mascot');
            }}
          />

          {/* TAB 1: WEEKDAYS */}
          {tab === 'days' ? (
            <>
              <Animated.View
                style={[
                  styles.heroCard,
                  { borderColor: activeDay.color, transform: [{ scale: heroBounce }] },
                ]}
              >
                <View style={styles.heroTopBadges}>
                  <View style={[styles.orderPill, { backgroundColor: activeDay.color }]}>
                    <Text style={styles.orderPillText}>Tag {activeDay.order} von 7</Text>
                  </View>
                  <View
                    style={[
                      styles.kindPill,
                      { backgroundColor: activeDay.isWeekend ? '#FFEAF0' : '#EAF3FC' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.kindPillText,
                        { color: activeDay.isWeekend ? Colors.pink : Colors.blue },
                      ]}
                    >
                      {activeDay.isWeekend ? 'Wochenende' : 'Werktag'}
                    </Text>
                  </View>
                  {activeDay.id === todayInfo.weekday.id ? (
                    <View style={styles.todayPill}>
                      <Ionicons name="star" size={13} color="#FFFFFF" />
                      <Text style={styles.todayPillText}>Heute!</Text>
                    </View>
                  ) : null}
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${activeDay.german} vorlesen`}
                  onPress={() => {
                    animateHero();
                    speakDay(activeDay);
                  }}
                  style={styles.heroCenter}
                >
                  <View style={[styles.heroIconCircle, { backgroundColor: activeDay.color }]}>
                    <Ionicons name={activeDay.icon} size={52} color="#FFFFFF" />
                  </View>
                  <Text style={[styles.heroBigTitle, { color: activeDay.color }]}>
                    {activeDay.german}
                  </Text>
                  {settings.showTurkishSubtitle ? (
                    <Text style={styles.heroTurkish}>{activeDay.turkish}</Text>
                  ) : null}
                  <Text style={styles.heroFact}>{activeDay.funActivityDe}</Text>

                  <View style={[styles.hearPill, { backgroundColor: activeDay.color }]}>
                    <Ionicons name="volume-high" size={18} color="#FFFFFF" />
                    <Text style={styles.hearPillText}>Nochmal hören</Text>
                  </View>
                </Pressable>
              </Animated.View>

              <Text style={styles.sectionHeading}>Die 7 Wochentage</Text>
              <View style={styles.daysGrid}>
                {GERMAN_WEEKDAYS.map((day, idx) => {
                  const active = idx === selectedDayIdx;
                  const isToday = day.id === todayInfo.weekday.id;
                  return (
                    <Pressable
                      key={day.id}
                      accessibilityRole="button"
                      onPress={() => {
                        setIsAutoTouring(false);
                        setMascotMood('happy');
                        setSelectedDayIdx(idx);
                      }}
                      style={({ pressed }) => [
                        styles.dayTile,
                        {
                          borderColor: active ? day.color : Colors.border,
                          backgroundColor: active ? day.color : Colors.surface,
                        },
                        pressed && styles.pressed,
                      ]}
                    >
                      <View style={styles.dayTileTop}>
                        <Text style={[styles.dayNum, active && styles.textWhite]}>{day.order}</Text>
                        {isToday ? (
                          <Ionicons
                            name="star"
                            size={14}
                            color={active ? '#FFF7AE' : Colors.orange}
                          />
                        ) : null}
                      </View>
                      <Ionicons name={day.icon} size={22} color={active ? '#FFFFFF' : day.color} />
                      <Text style={[styles.dayShort, active && styles.textWhite]}>{day.short}</Text>
                      <Text style={[styles.dayFull, active && styles.textWhite]} numberOfLines={1}>
                        {day.german}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          ) : null}

          {/* TAB 2: WEEKS */}
          {tab === 'weeks' ? (
            <>
              <Text style={styles.sectionHeading}>Gestern • Heute • Morgen</Text>
              <View style={styles.trioRow}>
                {[
                  {
                    label: 'Gestern',
                    entry: todayInfo.yesterday,
                    spoken: `Gestern war ${todayInfo.yesterday.german}!`,
                    bg: '#EEF4FA',
                  },
                  {
                    label: 'Heute',
                    entry: todayInfo.weekday,
                    spoken: `Heute ist ${todayInfo.weekday.german}!`,
                    bg: '#FFF4DA',
                  },
                  {
                    label: 'Morgen',
                    entry: todayInfo.tomorrow,
                    spoken: `Morgen ist ${todayInfo.tomorrow.german}!`,
                    bg: '#EAF9F0',
                  },
                ].map((slot) => (
                  <Pressable
                    key={slot.label}
                    accessibilityRole="button"
                    onPress={() =>
                      void playSteps([{ kind: 'speech', text: slot.spoken }], `trio:${slot.label}`)
                    }
                    style={({ pressed }) => [
                      styles.trioCard,
                      { backgroundColor: slot.bg, borderColor: slot.entry.color },
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.trioLabel}>{slot.label}</Text>
                    <View style={[styles.trioIcon, { backgroundColor: slot.entry.color }]}>
                      <Ionicons name={slot.entry.icon} size={22} color="#FFFFFF" />
                    </View>
                    <Text style={[styles.trioDay, { color: slot.entry.color }]}>
                      {slot.entry.german}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {/* Interactive 7-day week counter */}
              <View style={styles.weekCounterCard}>
                <View style={styles.weekCounterHead}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.weekCounterTitle}>Eine Woche hat 7 Tage!</Text>
                    <Text style={styles.weekCounterSub}>
                      {weekBeadsLit.length} / 7 Tage angetippt
                    </Text>
                  </View>
                  {weekBeadsLit.length > 0 ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setWeekBeadsLit([])}
                      style={({ pressed }) => [styles.smallResetBtn, pressed && styles.pressed]}
                    >
                      <Ionicons name="refresh" size={16} color={Colors.purple} />
                      <Text style={styles.smallResetText}>Neu</Text>
                    </Pressable>
                  ) : null}
                </View>

                <View style={styles.beadsRow}>
                  {GERMAN_WEEKDAYS.map((day, idx) => {
                    const lit = weekBeadsLit.includes(idx);
                    return (
                      <Pressable
                        key={day.id}
                        accessibilityRole="button"
                        onPress={() => handleWeekBeadPress(day, idx)}
                        style={({ pressed }) => [
                          styles.beadBtn,
                          {
                            borderColor: day.color,
                            backgroundColor: lit ? day.color : Colors.background,
                          },
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text style={[styles.beadNum, { color: lit ? '#FFFFFF' : day.color }]}>
                          {day.order}
                        </Text>
                        <Text style={[styles.beadShort, { color: lit ? '#FFFFFF' : Colors.textPrimary }]}>
                          {day.short}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <Text style={styles.sectionHeading}>Wochen entdecken</Text>
              <View style={styles.conceptsList}>
                {GERMAN_WEEK_CONCEPTS.map((c) => (
                  <Pressable
                    key={c.id}
                    accessibilityRole="button"
                    onPress={() => {
                      setMascotMood('happy');
                      void playSteps([{ kind: 'speech', text: c.spokenDe }], `week-concept:${c.id}`);
                    }}
                    style={({ pressed }) => [
                      styles.conceptCard,
                      { borderColor: c.color },
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={[styles.conceptIconBox, { backgroundColor: c.color }]}>
                      <Ionicons name={c.icon} size={26} color="#FFFFFF" />
                    </View>
                    <View style={styles.conceptBody}>
                      <View style={styles.conceptTitleRow}>
                        <Text style={[styles.conceptTitle, { color: c.color }]}>{c.german}</Text>
                        <View style={[styles.conceptBadge, { backgroundColor: c.color }]}>
                          <Text style={styles.conceptBadgeText}>{c.badge}</Text>
                        </View>
                      </View>
                      {settings.showTurkishSubtitle ? (
                        <Text style={styles.conceptTurkish}>{c.turkish}</Text>
                      ) : null}
                      <Text style={styles.conceptDetail}>{c.detailDe}</Text>
                    </View>
                    <Ionicons name="volume-high" size={22} color={c.color} />
                  </Pressable>
                ))}
              </View>
            </>
          ) : null}

          {/* TAB 3: MONTHS */}
          {tab === 'months' ? (
            <>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.seasonRow}
              >
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setSeasonFilter('all')}
                  style={({ pressed }) => [
                    styles.seasonChip,
                    seasonFilter === 'all' && { backgroundColor: Colors.purple, borderColor: Colors.purple },
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons name="earth" size={16} color={seasonFilter === 'all' ? '#FFFFFF' : Colors.purple} />
                  <Text
                    style={[
                      styles.seasonChipText,
                      seasonFilter === 'all' && styles.textWhite,
                    ]}
                  >
                    Alle 12
                  </Text>
                </Pressable>

                {GERMAN_SEASONS.map((season) => {
                  const active = seasonFilter === season.id;
                  return (
                    <Pressable
                      key={season.id}
                      accessibilityRole="button"
                      onPress={() => {
                        setIsAutoTouring(false);
                        setSeasonFilter(season.id);
                        const firstMonthIdx = GERMAN_MONTHS.findIndex((m) => m.seasonId === season.id);
                        if (firstMonthIdx >= 0) setSelectedMonthIdx(firstMonthIdx);
                        void playSteps(
                          [{ kind: 'speech', text: `${season.article} ${season.german}! ${season.funFactDe}` }],
                          `season:${season.id}`,
                        );
                      }}
                      style={({ pressed }) => [
                        styles.seasonChip,
                        active && { backgroundColor: season.color, borderColor: season.color },
                        pressed && styles.pressed,
                      ]}
                    >
                      <Ionicons
                        name={season.icon}
                        size={16}
                        color={active ? '#FFFFFF' : season.color}
                      />
                      <Text style={[styles.seasonChipText, active && styles.textWhite]}>
                        {season.german}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Animated.View
                style={[
                  styles.heroCard,
                  { borderColor: activeMonth.color, transform: [{ scale: heroBounce }] },
                ]}
              >
                <View style={styles.heroTopBadges}>
                  <View style={[styles.orderPill, { backgroundColor: activeMonth.color }]}>
                    <Text style={styles.orderPillText}>Monat {activeMonth.order} / 12</Text>
                  </View>
                  <View style={[styles.kindPill, { backgroundColor: activeSeason.bgTint }]}>
                    <Ionicons name={activeSeason.icon} size={13} color={activeSeason.color} />
                    <Text style={[styles.kindPillText, { color: activeSeason.color }]}>
                      {activeSeason.german}
                    </Text>
                  </View>
                  <View style={styles.daysCountPill}>
                    <Text style={styles.daysCountText}>{activeMonth.daysCount}</Text>
                  </View>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${activeMonth.german} vorlesen`}
                  onPress={() => {
                    animateHero();
                    speakMonth(activeMonth);
                  }}
                  style={styles.heroCenter}
                >
                  <View style={[styles.heroIconCircle, { backgroundColor: activeMonth.color }]}>
                    <Ionicons name={activeMonth.icon} size={52} color="#FFFFFF" />
                  </View>
                  <Text style={[styles.heroBigTitle, { color: activeMonth.color }]}>
                    {activeMonth.german}
                  </Text>
                  {settings.showTurkishSubtitle ? (
                    <Text style={styles.heroTurkish}>{activeMonth.turkish}</Text>
                  ) : null}
                  <Text style={styles.heroFact}>{activeMonth.funFactDe}</Text>

                  <View style={[styles.hearPill, { backgroundColor: activeMonth.color }]}>
                    <Ionicons name="volume-high" size={18} color="#FFFFFF" />
                    <Text style={styles.hearPillText}>Nochmal hören</Text>
                  </View>
                </Pressable>
              </Animated.View>

              <Text style={styles.sectionHeading}>Die 12 Monate im Jahr</Text>
              <View style={styles.monthsGrid}>
                {filteredMonths.map((month) => {
                  const fullIdx = GERMAN_MONTHS.findIndex((m) => m.id === month.id);
                  const active = fullIdx === selectedMonthIdx;
                  const isNow = month.id === todayInfo.month.id;
                  return (
                    <Pressable
                      key={month.id}
                      accessibilityRole="button"
                      onPress={() => {
                        setIsAutoTouring(false);
                        setMascotMood('happy');
                        if (fullIdx >= 0) setSelectedMonthIdx(fullIdx);
                      }}
                      style={({ pressed }) => [
                        styles.monthTile,
                        {
                          borderColor: active ? month.color : Colors.border,
                          backgroundColor: active ? month.color : Colors.surface,
                        },
                        pressed && styles.pressed,
                      ]}
                    >
                      <View style={styles.dayTileTop}>
                        <Text style={[styles.dayNum, active && styles.textWhite]}>{month.order}</Text>
                        {isNow ? (
                          <Ionicons
                            name="star"
                            size={13}
                            color={active ? '#FFF7AE' : Colors.orange}
                          />
                        ) : null}
                      </View>
                      <Ionicons name={month.icon} size={22} color={active ? '#FFFFFF' : month.color} />
                      <Text style={[styles.monthName, active && styles.textWhite]} numberOfLines={1}>
                        {month.german}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </PlaygroundBackdrop>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  topControls: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingBottom: Spacing.xs,
  },
  tabRow: {
    flexDirection: 'row',
    gap: 8,
    flex: 1,
    minWidth: 230,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    borderWidth: 2,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  autoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: Radii.pill,
    backgroundColor: Colors.orange,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    ...Shadows.card,
  },
  autoBtnActive: {
    backgroundColor: Colors.heart,
  },
  autoBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  scroll: {
    flex: 1,
  },
  content: {
    width: '100%',
    alignSelf: 'center',
    gap: Spacing.md,
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.xxl,
  },
  heroCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.lg,
    borderWidth: 3,
    ...Shadows.floating,
  },
  heroTopBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  orderPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  orderPillText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  kindPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  kindPillText: {
    fontSize: 12,
    fontWeight: '800',
  },
  todayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.orange,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  todayPillText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  daysCountPill: {
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  daysCountText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  heroCenter: {
    alignItems: 'center',
    marginTop: Spacing.md,
    gap: 8,
  },
  heroIconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.card,
  },
  heroBigTitle: {
    fontSize: 36,
    fontWeight: '900',
    textAlign: 'center',
  },
  heroTurkish: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  heroFact: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
    lineHeight: 21,
    maxWidth: 480,
  },
  hearPill: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: Radii.pill,
    ...Shadows.card,
  },
  hearPillText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.textPrimary,
    marginTop: Spacing.xs,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
  },
  dayTile: {
    width: 92,
    borderRadius: Radii.lg,
    padding: 10,
    alignItems: 'center',
    gap: 4,
    borderWidth: 2,
    ...Shadows.card,
  },
  dayTileTop: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dayNum: {
    fontSize: 11,
    fontWeight: '900',
    color: Colors.textSecondary,
  },
  dayShort: {
    fontSize: 17,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  dayFull: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  textWhite: {
    color: '#FFFFFF',
  },
  trioRow: {
    flexDirection: 'row',
    gap: 10,
  },
  trioCard: {
    flex: 1,
    borderRadius: Radii.xl,
    padding: Spacing.md,
    alignItems: 'center',
    gap: 6,
    borderWidth: 2,
    ...Shadows.card,
  },
  trioLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
  },
  trioIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trioDay: {
    fontSize: 15,
    fontWeight: '900',
    textAlign: 'center',
  },
  weekCounterCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.md,
    borderWidth: 2,
    borderColor: Colors.blue,
    gap: 12,
    ...Shadows.card,
  },
  weekCounterHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  weekCounterTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  weekCounterSub: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 2,
  },
  smallResetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F3EEFA',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  smallResetText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.purple,
  },
  beadsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  beadBtn: {
    width: 44,
    height: 54,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  beadNum: {
    fontSize: 12,
    fontWeight: '900',
  },
  beadShort: {
    fontSize: 14,
    fontWeight: '900',
  },
  conceptsList: {
    gap: 10,
  },
  conceptCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.md,
    borderWidth: 2,
    ...Shadows.card,
  },
  conceptIconBox: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  conceptBody: {
    flex: 1,
    gap: 3,
  },
  conceptTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  conceptTitle: {
    fontSize: 17,
    fontWeight: '900',
  },
  conceptBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  conceptBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  conceptTurkish: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  conceptDetail: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textPrimary,
    lineHeight: 18,
  },
  seasonRow: {
    gap: 8,
    paddingVertical: 4,
  },
  seasonChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    borderWidth: 2,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  seasonChipText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  monthsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
  },
  monthTile: {
    width: 102,
    borderRadius: Radii.lg,
    padding: 10,
    alignItems: 'center',
    gap: 5,
    borderWidth: 2,
    ...Shadows.card,
  },
  monthName: {
    fontSize: 14,
    fontWeight: '900',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.92,
  },
});
