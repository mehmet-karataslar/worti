import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  formatGermanDisplay,
  getCategories,
  getWordById,
} from '../../core/content/repository';
import { getTemplate } from '../../features/atelier/templates';
import { normalizeChildName } from '../../features/companion';
import {
  formatDuration,
  formatWhen,
  GAME_INFO,
  SKILL_INFO,
  useParentReport,
  type DayActivity,
  type ParentReport,
  type WorldStage,
} from '../../features/insights';
import { GERMAN_ALPHABET } from '../../features/learning/alphabetData';
import { GERMAN_NUMBERS } from '../../features/learning/numbersData';
import { WORLDS, type World } from '../../features/worlds';
import { useAppStore } from '../../stores/useAppStore';
import { Colors, Radii, Spacing } from '../../theme';
import { GAME_TYPES, type GameType } from '../../types';
import { parentStyles } from './parentStyles';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const WEEKDAY_SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const WEEKDAY_LONG = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

const STAGE_TEXT: Record<WorldStage, string> = {
  not_started: 'Henüz başlamadı',
  started: 'Keşfetmeye başladı',
  halfway: 'Yolun ortasında',
  mostly: 'Çoğunu keşfetti',
  complete: 'Hepsini keşfetti',
};

/** Worlds that open their own screen are measured by the games that belong to them. */
const WORLD_GAMES: Record<string, GameType[]> = {
  alphabet: ['letter_hunt'],
  numbers: ['count_fruits', 'fruit_basket'],
  calendar: ['calendar_quiz'],
};

function wordLabel(wordId: string): { german: string; turkish: string } | null {
  const word = getWordById(wordId);
  if (!word) return null;
  return { german: formatGermanDisplay(word.german.fullName), turkish: word.turkish.name };
}

function StatTile({ value, label, icon, color }: { value: string; label: string; icon: IconName; color: string }) {
  return (
    <View style={styles.tile}>
      <Ionicons name={icon} size={18} color={color} />
      <Text style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

/** Seven thin bars, one measure, no second axis. Tap a day to read its numbers. */
function WeekChart({ days, useMinutes }: { days: DayActivity[]; useMinutes: boolean }) {
  const [selected, setSelected] = useState(days.length - 1);
  const valueOf = (d: DayActivity) => (useMinutes ? d.activeMs / 60000 : d.rounds);
  const max = Math.max(1, ...days.map(valueOf));
  const active = days[selected] ?? days[days.length - 1];
  const activeDate = new Date(active.startsAt);

  return (
    <View style={styles.chartWrap}>
      <View style={styles.chartPlot}>
        {days.map((d, idx) => {
          const value = valueOf(d);
          const isSelected = idx === selected;
          const weekday = new Date(d.startsAt).getDay();
          return (
            <Pressable
              key={d.day}
              accessibilityRole="button"
              accessibilityLabel={`${WEEKDAY_LONG[weekday]}: ${formatDuration(d.activeMs)}, ${d.rounds} tur`}
              onPress={() => setSelected(idx)}
              style={styles.chartCol}
            >
              <Text style={styles.chartValue}>
                {isSelected && value > 0
                  ? useMinutes
                    ? `${Math.max(1, Math.round(value))} dk`
                    : `${value}`
                  : ' '}
              </Text>
              <View style={styles.chartBarArea}>
                <View
                  style={[
                    styles.chartBar,
                    value > 0
                      ? { height: `${Math.max(6, (value / max) * 100)}%` }
                      : styles.chartBarEmpty,
                    value > 0 && { backgroundColor: isSelected ? Colors.purple : '#CDBDE6' },
                  ]}
                />
              </View>
              <Text style={[styles.chartDay, isSelected && styles.chartDaySelected]}>
                {idx === days.length - 1 ? 'Bugün' : WEEKDAY_SHORT[weekday]}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.chartDetail}>
        <Text style={styles.chartDetailTitle}>
          {selected === days.length - 1 ? 'Bugün' : WEEKDAY_LONG[activeDate.getDay()]},{' '}
          {activeDate.getDate()}.{activeDate.getMonth() + 1}.
        </Text>
        <Text style={parentStyles.muted}>
          {active.activeMs > 0 || active.rounds > 0
            ? `${formatDuration(active.activeMs)} açık kaldı · ${active.rounds} oyun turu`
            : 'Bu gün oynanmadı'}
        </Text>
      </View>
    </View>
  );
}

function WorldRow({
  world,
  title,
  detail,
  pct,
}: {
  world: World;
  title: string;
  detail: string;
  pct: number | null;
}) {
  return (
    <View style={styles.worldRow}>
      <View style={[parentStyles.iconBubble, { backgroundColor: world.color }]}>
        <Ionicons name={world.icon as IconName} size={20} color={Colors.textOnColor} />
      </View>
      <View style={styles.flex}>
        <View style={styles.rowBetween}>
          <Text style={parentStyles.rowTitle}>{title}</Text>
          <Text style={styles.rowMeta}>{detail}</Text>
        </View>
        {pct !== null ? (
          <View style={[parentStyles.track, styles.worldTrack]}>
            <View
              style={[parentStyles.trackFill, { width: `${pct}%`, backgroundColor: world.color }]}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}

function recentLine(item: ParentReport['recent'][number]): { icon: IconName; color: string; title: string; sub: string } {
  if (item.kind === 'painting') {
    const template = getTemplate(item.templateId);
    return {
      icon: 'brush',
      color: '#F28DB2',
      title: `Boyama: ${template?.german ?? 'Serbest çizim'}`,
      sub: 'Mal-Atelier',
    };
  }
  const info = GAME_INFO[item.gameType];
  return {
    icon: info.icon as IconName,
    color: info.color,
    title: info.german,
    sub: `${item.rounds} tur tamamladı`,
  };
}

export function ReportTab() {
  const { report, now } = useParentReport();
  const childName = useAppStore((s) => normalizeChildName(s.settings.childName));
  const tracedGlyphs = useAppStore((s) => s.settings.tracedGlyphs);
  const tracedNumbers = (tracedGlyphs ?? []).filter((g) => /^\d+$/.test(g)).length;
  const tracedLetters = (tracedGlyphs ?? []).length - tracedNumbers;
  const [showModules, setShowModules] = useState(false);
  const categories = useMemo(() => getCategories(), []);

  const { today, week, totals } = report;
  const playedToday =
    today.activeMs > 0 || today.rounds > 0 || today.wordsPracticed > 0 || today.paintings > 0;
  const useMinutes = week.activeMs > 0;
  const favoriteGame = report.favoriteGame ? GAME_INFO[report.favoriteGame] : null;
  const favoriteWorld = WORLDS.find((w) => w.id === report.favoriteWorldId);
  const gameRounds = (types: GameType[]) =>
    report.games.filter((g) => types.includes(g.gameType)).reduce((sum, g) => sum + g.rounds, 0);
  const skillMax = Math.max(1, ...report.skills.map((s) => s.rounds));
  const unplayed = GAME_TYPES.filter((type) => !report.games.some((g) => g.gameType === type));
  const lastPainting = report.lastPaintedTemplateIds[0]
    ? getTemplate(report.lastPaintedTemplateIds[0])
    : undefined;

  return (
    <>
      <View style={styles.todayCard}>
        <Text style={styles.todayTitle}>{childName} bugün</Text>
        {playedToday ? (
          <View style={styles.todayGrid}>
            <View style={styles.todayItem}>
              <Text style={styles.todayValue}>{formatDuration(today.activeMs)}</Text>
              <Text style={styles.todayLabel}>uygulama süresi</Text>
            </View>
            <View style={styles.todayItem}>
              <Text style={styles.todayValue}>{today.rounds}</Text>
              <Text style={styles.todayLabel}>oyun turu</Text>
            </View>
            <View style={styles.todayItem}>
              <Text style={styles.todayValue}>{today.wordsPracticed}</Text>
              <Text style={styles.todayLabel}>kelime çalıştı</Text>
            </View>
            <View style={styles.todayItem}>
              <Text style={styles.todayValue}>{today.paintings}</Text>
              <Text style={styles.todayLabel}>boyama yaptı</Text>
            </View>
          </View>
        ) : (
          <Text style={styles.todayEmpty}>
            Bugün henüz oynamadı. Oynadıkça süre, oyunlar ve çalışılan kelimeler burada görünür.
          </Text>
        )}
      </View>

      {!report.hasAnyActivity ? (
        <View style={parentStyles.card}>
          <Text style={parentStyles.rowTitle}>Rapor oynadıkça dolacak</Text>
          <Text style={parentStyles.muted}>
            {childName} kelimeleri dinledikçe, oyun oynadıkça ve boyama yaptıkça burada neleri
            sevdiğini, hangi dünyada nereye geldiğini ve birlikte tekrar edebileceğiniz kelimeleri
            göreceksiniz. Tüm bilgiler yalnızca bu cihazda saklanır.
          </Text>
        </View>
      ) : null}

      <Text style={parentStyles.sectionTitle}>
        Son 7 gün · {useMinutes ? 'günlük süre (dakika)' : 'günlük oyun turu'}
      </Text>
      <View style={parentStyles.card}>
        <WeekChart days={week.days} useMinutes={useMinutes} />
        <View style={parentStyles.divider} />
        <Text style={parentStyles.muted}>
          Son 7 günde {week.activeDays} gün oynadı · toplam {formatDuration(week.activeMs)} ·{' '}
          {week.rounds} oyun turu
          {!useMinutes && totals.rounds > 0
            ? '. Süre ölçümü bu sürümle başladı; önceki günler için süre bilgisi yok.'
            : ''}
        </Text>
      </View>

      <Text style={parentStyles.sectionTitle}>En çok sevdikleri</Text>
      <View style={parentStyles.card}>
        <View style={styles.favRow}>
          <View
            style={[
              parentStyles.iconBubble,
              { backgroundColor: favoriteGame?.color ?? Colors.surfaceMuted },
            ]}
          >
            <Ionicons
              name={(favoriteGame?.icon ?? 'game-controller') as IconName}
              size={20}
              color={favoriteGame ? Colors.textOnColor : Colors.textMuted}
            />
          </View>
          <View style={styles.flex}>
            <Text style={styles.favLabel}>En sevdiği oyun</Text>
            <Text style={parentStyles.rowTitle}>{favoriteGame?.german ?? 'Henüz belli değil'}</Text>
            <Text style={parentStyles.rowSub}>
              {favoriteGame ? favoriteGame.turkish : 'Birkaç oyun oynayınca burada görünür.'}
            </Text>
          </View>
        </View>

        <View style={parentStyles.divider} />

        <View style={styles.favRow}>
          <View
            style={[
              parentStyles.iconBubble,
              { backgroundColor: favoriteWorld?.color ?? Colors.surfaceMuted },
            ]}
          >
            <Ionicons
              name={(favoriteWorld?.icon ?? 'earth') as IconName}
              size={20}
              color={favoriteWorld ? Colors.textOnColor : Colors.textMuted}
            />
          </View>
          <View style={styles.flex}>
            <Text style={styles.favLabel}>En çok vakit geçirdiği dünya</Text>
            <Text style={parentStyles.rowTitle}>{favoriteWorld?.label ?? 'Henüz belli değil'}</Text>
            <Text style={parentStyles.rowSub}>
              {favoriteWorld
                ? 'Kelimeleri en çok burada dinledi ve oynadı.'
                : 'Dünyaları gezdikçe burada görünür.'}
            </Text>
          </View>
        </View>

        {report.topWords.length > 0 ? (
          <>
            <View style={parentStyles.divider} />
            <Text style={styles.favLabel}>En çok dinlediği kelimeler</Text>
            <View style={parentStyles.chipWrap}>
              {report.topWords.map((w) => {
                const label = wordLabel(w.wordId);
                if (!label) return null;
                return (
                  <View key={w.wordId} style={parentStyles.chip}>
                    <Text style={parentStyles.chipText}>{label.german}</Text>
                    <Text style={parentStyles.chipSub}>
                      {label.turkish} · {w.listens}×
                    </Text>
                  </View>
                );
              })}
            </View>
          </>
        ) : null}

        <View style={parentStyles.divider} />
        <View style={styles.rowBetween}>
          <Text style={parentStyles.muted}>Kalp verdiği kelimeler</Text>
          <Text style={styles.rowMeta}>{totals.favorites}</Text>
        </View>
        <View style={styles.rowBetween}>
          <Text style={parentStyles.muted}>Galerideki boyamalar</Text>
          <Text style={styles.rowMeta}>
            {totals.paintings}
            {lastPainting ? ` · son: ${lastPainting.german}` : ''}
          </Text>
        </View>
      </View>

      <Text style={parentStyles.sectionTitle}>Genel durum</Text>
      <View style={styles.tileGrid}>
        <StatTile
          value={`${totals.wordsDiscovered} / ${totals.wordsTotal}`}
          label="keşfedilen kelime"
          icon="search"
          color={Colors.blue}
        />
        <StatTile value={`${totals.listens}`} label="dinleme" icon="volume-high" color={Colors.green} />
        <StatTile
          value={`${totals.rounds}`}
          label="tamamlanan oyun turu"
          icon="game-controller"
          color={Colors.orange}
        />
        <StatTile
          value={totals.firstTryPct === null ? '–' : `%${totals.firstTryPct}`}
          label="ilk denemede doğru"
          icon="checkmark-done"
          color={Colors.success}
        />
        <StatTile
          value={formatDuration(totals.activeMs)}
          label="toplam uygulama süresi"
          icon="time"
          color={Colors.purple}
        />
        <StatTile value={`${totals.paintings}`} label="boyama" icon="brush" color={Colors.pink} />
      </View>

      <Text style={parentStyles.sectionTitle}>Hangi aşamada?</Text>
      <Text style={parentStyles.sectionHint}>
        Bir kelime, dinlendiğinde ya da kartı açıldığında “keşfedilmiş” sayılır.
      </Text>
      <View style={parentStyles.card}>
        {WORLDS.map((world) => {
          const summary = report.worlds.find((w) => w.worldId === world.id);
          if (summary) {
            return (
              <WorldRow
                key={world.id}
                world={world}
                title={world.label}
                detail={`${STAGE_TEXT[summary.stage]} · ${summary.explored}/${summary.total}`}
                pct={summary.pct}
              />
            );
          }
          if (WORLD_GAMES[world.id]) {
            const rounds = gameRounds(WORLD_GAMES[world.id]);
            const written =
              world.id === 'alphabet'
                ? { count: tracedLetters, total: GERMAN_ALPHABET.length, noun: 'harf' }
                : world.id === 'numbers'
                  ? { count: tracedNumbers, total: GERMAN_NUMBERS.length, noun: 'sayı' }
                  : null;
            const parts = [
              written ? `${written.count}/${written.total} ${written.noun} yazdı` : null,
              rounds > 0 ? `${rounds} oyun turu` : written ? null : 'Henüz oyun oynamadı',
            ].filter(Boolean);
            return (
              <WorldRow
                key={world.id}
                world={world}
                title={world.label}
                detail={parts.join(' · ')}
                pct={written ? Math.round((written.count / written.total) * 100) : null}
              />
            );
          }
          if (world.id === 'atelier') {
            return (
              <WorldRow
                key={world.id}
                world={world}
                title={world.label}
                detail={totals.paintings > 0 ? `${totals.paintings} boyama` : 'Henüz boyama yok'}
                pct={null}
              />
            );
          }
          return null;
        })}

        <Pressable
          accessibilityRole="button"
          onPress={() => setShowModules((v) => !v)}
          style={({ pressed }) => [parentStyles.secondaryBtn, pressed && parentStyles.pressed]}
        >
          <Ionicons
            name={showModules ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={Colors.textPrimary}
          />
          <Text style={parentStyles.secondaryBtnText}>
            {showModules ? 'Konu listesini gizle' : `Tüm konuları göster (${categories.length})`}
          </Text>
        </Pressable>

        {showModules
          ? categories.map((cat) => {
              const entry = report.categories[cat.id] ?? { explored: 0, total: 0 };
              const share = entry.total > 0 ? Math.round((entry.explored / entry.total) * 100) : 0;
              return (
                <View key={cat.id} style={styles.moduleRow}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.moduleName}>
                      {cat.germanName}
                      <Text style={parentStyles.chipSub}> · {cat.turkishName}</Text>
                    </Text>
                    <Text style={styles.rowMeta}>
                      {entry.explored}/{entry.total}
                    </Text>
                  </View>
                  <View style={parentStyles.track}>
                    <View
                      style={[
                        parentStyles.trackFill,
                        { width: `${share}%`, backgroundColor: cat.accentColor },
                      ]}
                    />
                  </View>
                </View>
              );
            })
          : null}
      </View>

      <Text style={parentStyles.sectionTitle}>Neye çalıştı?</Text>
      <Text style={parentStyles.sectionHint}>Beceri alanına göre tamamlanan oyun turları.</Text>
      <View style={parentStyles.card}>
        {report.skills.map(({ skill, rounds }) => {
          const info = SKILL_INFO[skill];
          return (
            <View key={skill} style={styles.skillRow}>
              <Ionicons name={info.icon as IconName} size={18} color={Colors.textSecondary} />
              <Text style={styles.skillName}>{info.turkish}</Text>
              <View style={[parentStyles.track, styles.flex]}>
                {rounds > 0 ? (
                  <View
                    style={[
                      parentStyles.trackFill,
                      {
                        width: `${Math.max(4, (rounds / skillMax) * 100)}%`,
                        backgroundColor: Colors.blue,
                      },
                    ]}
                  />
                ) : null}
              </View>
              <Text style={styles.skillValue}>{rounds}</Text>
            </View>
          );
        })}
      </View>

      <Text style={parentStyles.sectionTitle}>Oyunlar</Text>
      <View style={parentStyles.card}>
        {report.games.length === 0 ? (
          <Text style={parentStyles.muted}>Henüz oyun oynanmadı.</Text>
        ) : (
          report.games.map((game, idx) => {
            const info = GAME_INFO[game.gameType];
            return (
              <React.Fragment key={game.gameType}>
                {idx > 0 ? <View style={parentStyles.divider} /> : null}
                <View style={styles.favRow}>
                  <View style={[parentStyles.iconBubble, { backgroundColor: info.color }]}>
                    <Ionicons name={info.icon as IconName} size={20} color={Colors.textOnColor} />
                  </View>
                  <View style={styles.flex}>
                    <View style={styles.rowBetween}>
                      <Text style={parentStyles.rowTitle}>{info.german}</Text>
                      <Text style={styles.rowMeta}>{game.rounds} tur</Text>
                    </View>
                    <Text style={parentStyles.rowSub}>{info.turkish}</Text>
                    <Text style={parentStyles.rowSub}>
                      İlk denemede doğru: %{game.firstTryPct} · son oynama:{' '}
                      {formatWhen(game.lastPlayedAt, now)}
                    </Text>
                  </View>
                </View>
              </React.Fragment>
            );
          })
        )}
        {unplayed.length > 0 && report.games.length > 0 ? (
          <>
            <View style={parentStyles.divider} />
            <Text style={parentStyles.muted}>
              Henüz denemediği oyunlar: {unplayed.map((type) => GAME_INFO[type].german).join(', ')}
            </Text>
          </>
        ) : null}
      </View>

      {report.practiceWords.length > 0 ? (
        <>
          <Text style={parentStyles.sectionTitle}>Birlikte tekrar edebileceğiniz kelimeler</Text>
          <Text style={parentStyles.sectionHint}>
            Oyunlarda ilk denemede birden fazla kez karıştırdığı kelimeler. Uygulama yanlış cevabı
            çocuğa hata olarak göstermez; bu liste yalnızca size yol göstermek içindir.
          </Text>
          <View style={parentStyles.card}>
            <View style={parentStyles.chipWrap}>
              {report.practiceWords.map((w) => {
                const label = wordLabel(w.wordId);
                if (!label) return null;
                return (
                  <View key={w.wordId} style={parentStyles.chip}>
                    <Text style={parentStyles.chipText}>{label.german}</Text>
                    <Text style={parentStyles.chipSub}>
                      {label.turkish} · {w.slips} kez
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        </>
      ) : null}

      {report.recent.length > 0 ? (
        <>
          <Text style={parentStyles.sectionTitle}>Son etkinlikler</Text>
          <View style={parentStyles.card}>
            {report.recent.map((item, idx) => {
              const line = recentLine(item);
              return (
                <View key={`${item.kind}-${item.at}-${idx}`} style={styles.favRow}>
                  <View style={[styles.recentDot, { backgroundColor: line.color }]}>
                    <Ionicons name={line.icon} size={16} color={Colors.textOnColor} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={parentStyles.rowTitle}>{line.title}</Text>
                    <Text style={parentStyles.rowSub}>{line.sub}</Text>
                  </View>
                  <Text style={styles.rowMeta}>{formatWhen(item.at, now)}</Text>
                </View>
              );
            })}
          </View>
        </>
      ) : null}

      {report.recentWordIds.length > 0 ? (
        <>
          <Text style={parentStyles.sectionTitle}>Son çalıştığı kelimeler</Text>
          <View style={parentStyles.chipWrap}>
            {report.recentWordIds.map((id) => {
              const label = wordLabel(id);
              if (!label) return null;
              return (
                <View key={id} style={parentStyles.chip}>
                  <Text style={parentStyles.chipText}>{label.german}</Text>
                  <Text style={parentStyles.chipSub}>{label.turkish}</Text>
                </View>
              );
            })}
          </View>
        </>
      ) : null}

      <Text style={[parentStyles.muted, styles.privacy]}>
        Bu rapordaki tüm bilgiler yalnızca bu cihazda saklanır; hiçbir yere gönderilmez.
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rowMeta: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  todayCard: {
    backgroundColor: Colors.purple,
    borderRadius: Radii.xl,
    padding: Spacing.lg,
    gap: 14,
  },
  todayTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.textOnColor,
  },
  todayGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  todayItem: {
    flexGrow: 1,
    flexBasis: '46%',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: Radii.md,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  todayValue: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.textOnColor,
  },
  todayLabel: {
    marginTop: 2,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textOnColor,
  },
  todayEmpty: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    color: Colors.textOnColor,
  },
  tileGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tile: {
    flexGrow: 1,
    flexBasis: '30%',
    minWidth: 104,
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    gap: 4,
  },
  tileValue: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  tileLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  chartWrap: { gap: 12 },
  chartPlot: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  chartCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingBottom: 6,
  },
  chartValue: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  chartBarArea: {
    height: 96,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  chartBar: {
    width: 22,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  chartBarEmpty: {
    height: 3,
    backgroundColor: Colors.border,
  },
  chartDay: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  chartDaySelected: {
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  chartDetail: { gap: 2 },
  chartDetailTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  favRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  favLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  worldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  worldTrack: { marginTop: 8 },
  moduleRow: { gap: 6 },
  moduleName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  skillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  skillName: {
    width: 124,
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  skillValue: {
    width: 34,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  recentDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacy: {
    textAlign: 'center',
    marginTop: Spacing.xs,
  },
});
