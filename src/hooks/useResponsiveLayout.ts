import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

export interface ResponsiveLayout {
  width: number;
  height: number;
  isCompactMobile: boolean;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isWideRow: boolean;
  containerMaxWidth: number;
  narrowMaxWidth: number;
  horizontalPadding: number;
  gridGap: number;
  categoryColumns: number;
  wordColumns: number;
  effectiveContentWidth: number;
  categoryCardWidth: number;
  wordCardWidth: number;
  gameCardSize: number;
  matchColumns: number;
  matchCardSize: number;
}

export function computeResponsiveLayout(width: number, height: number): ResponsiveLayout {
  const safeW = Math.max(320, width);
  const safeH = Math.max(480, height);

  const isCompactMobile = safeW < 390;
  const isMobile = safeW < 640;
  const isTablet = safeW >= 640 && safeW < 1024;
  const isDesktop = safeW >= 1024;
  const isWideRow = safeW >= 840;

  const containerMaxWidth = isMobile ? safeW : isTablet ? 900 : 1180;
  const narrowMaxWidth = isMobile ? safeW : 760;
  const horizontalPadding = isCompactMobile ? 12 : isMobile ? 14 : isTablet ? 20 : 28;
  const gridGap = isCompactMobile ? 10 : isMobile ? 12 : 16;

  const categoryColumns = safeW < 640 ? 2 : safeW < 960 ? 3 : safeW < 1280 ? 4 : 5;
  const wordColumns = safeW < 640 ? 2 : safeW < 960 ? 3 : 4;

  const effectiveContentWidth = Math.max(
    240,
    Math.min(safeW, containerMaxWidth) - horizontalPadding * 2,
  );

  const categoryCardWidth = Math.floor(
    (effectiveContentWidth - gridGap * (categoryColumns - 1)) / categoryColumns,
  );
  const wordCardWidth = Math.floor(
    (effectiveContentWidth - gridGap * (wordColumns - 1)) / wordColumns,
  );

  const gameBoardWidth = Math.min(safeW, 640) - horizontalPadding * 2;
  const gameByWidth = Math.floor((gameBoardWidth - gridGap) / 2);
  const gameByHeight = Math.floor((safeH - 260) / 2);
  const gameCardSize = Math.max(128, Math.min(gameByWidth, gameByHeight, 240));

  const matchColumns = safeW >= 760 ? 3 : 2;
  const matchRows = Math.ceil(6 / matchColumns);
  const matchBoardWidth =
    Math.min(safeW, matchColumns === 3 ? 740 : 520) - horizontalPadding * 2;
  const matchByW = Math.floor((matchBoardWidth - gridGap * (matchColumns - 1)) / matchColumns);
  const matchByH = Math.floor(
    (safeH - 230 - gridGap * (matchRows - 1)) / matchRows,
  );
  const matchCardSize = Math.max(116, Math.min(matchByW, matchByH, 220));

  return {
    width: safeW,
    height: safeH,
    isCompactMobile,
    isMobile,
    isTablet,
    isDesktop,
    isWideRow,
    containerMaxWidth,
    narrowMaxWidth,
    horizontalPadding,
    gridGap,
    categoryColumns,
    wordColumns,
    effectiveContentWidth,
    categoryCardWidth,
    wordCardWidth,
    gameCardSize,
    matchColumns,
    matchCardSize,
  };
}

export function useResponsiveLayout(): ResponsiveLayout {
  const { width, height } = useWindowDimensions();
  return useMemo(() => computeResponsiveLayout(width, height), [width, height]);
}
