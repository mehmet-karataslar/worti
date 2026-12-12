import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { getAllWords } from '../../core/content/repository';
import { database } from '../../core/database';
import { useAppStore } from '../../stores/useAppStore';
import { useAtelierStore } from '../../stores/useAtelierStore';
import type { DailyUsage, GameResultRecord } from '../../types';
import { WORLDS } from '../worlds';
import { buildParentReport, type ParentReport, type ReportCatalog } from './parentReport';

let catalogCache: ReportCatalog | null = null;

export function getReportCatalog(): ReportCatalog {
  if (!catalogCache) {
    catalogCache = {
      words: getAllWords().map((w) => ({ id: w.id, categoryIds: w.categories })),
      worlds: WORLDS.filter((w) => w.categoryIds && w.categoryIds.length > 0).map((w) => ({
        id: w.id,
        categoryIds: w.categoryIds ?? [],
      })),
    };
  }
  return catalogCache;
}

/** The parents' report, rebuilt from what is stored on the device each time the screen opens. */
export function useParentReport(): { report: ParentReport; loading: boolean; now: number } {
  const progress = useAppStore((s) => s.progressMap);
  const favorites = useAppStore((s) => s.favorites);
  const artworks = useAtelierStore((s) => s.artworks);
  const loadArtworks = useAtelierStore((s) => s.loadArtworks);

  const [history, setHistory] = useState<{
    results: GameResultRecord[];
    usage: DailyUsage[];
    now: number;
  } | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void loadArtworks();
      void Promise.all([database.listGameResults(), database.listUsage()])
        .then(([results, usage]) => {
          if (alive) setHistory({ results, usage, now: Date.now() });
        })
        .catch(() => {
          if (alive) setHistory({ results: [], usage: [], now: Date.now() });
        });
      return () => {
        alive = false;
      };
    }, [loadArtworks]),
  );

  const now = history?.now ?? Date.now();
  const report = useMemo(
    () =>
      buildParentReport(
        {
          now,
          progress,
          favorites,
          results: history?.results ?? [],
          usage: history?.usage ?? [],
          artworks,
        },
        getReportCatalog(),
      ),
    [now, progress, favorites, history, artworks],
  );

  return { report, loading: history === null, now };
}
