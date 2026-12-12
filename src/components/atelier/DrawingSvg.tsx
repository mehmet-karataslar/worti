import React, { useId, useMemo } from 'react';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';
import {
  BACKGROUND_PATH,
  BACKGROUND_REGION_ID,
  CANVAS_SIZE,
  deriveRenderState,
  emptyStrokes,
  OUTLINE_COLOR,
  PAPER_COLOR,
  type ColoringTemplate,
  type DrawAction,
  type StrokeAction,
} from '../../features/atelier';

/**
 * - paint:   the child's work (fills, pen strokes) under the black outlines
 * - outline: an untouched colouring page
 * - sample:  a ready-coloured preview
 * - shadow:  a solid silhouette for the shadow game
 */
export type DrawingMode = 'paint' | 'outline' | 'sample' | 'shadow';

const SHADOW_COLOR = '#39424E';
const OUTLINE_WIDTH = 5;
const NO_ACTIONS: readonly DrawAction[] = [];

interface DrawingSvgProps {
  template: ColoringTemplate;
  size: number;
  mode: DrawingMode;
  actions?: readonly DrawAction[];
  /** Stroke currently under the finger (paint mode only). */
  live?: StrokeAction | null;
}

interface RegionLayerProps {
  d: string;
  fill: string;
  strokes: StrokeAction[];
  live: StrokeAction | null;
  clipId: string | null;
  /** Outline colour, or null for the borderless paper background. */
  outline: string | null;
}

function StrokePath({ stroke }: { stroke: StrokeAction }) {
  return (
    <Path
      d={stroke.d}
      stroke={stroke.color}
      strokeWidth={stroke.width}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  );
}

/** One colourable area plus the pen marks confined to it. Memoised so a moving finger only repaints its own region. */
const RegionLayer = React.memo(function RegionLayer({
  d,
  fill,
  strokes,
  live,
  clipId,
  outline,
}: RegionLayerProps) {
  const hasInk = strokes.length > 0 || live !== null;
  return (
    <G>
      <Path d={d} fill={fill} />
      {hasInk ? (
        <G clipPath={clipId ? `url(#${clipId})` : undefined}>
          {strokes.map((stroke, idx) => (
            <StrokePath key={idx} stroke={stroke} />
          ))}
          {live ? <StrokePath stroke={live} /> : null}
        </G>
      ) : null}
      {/* Drawn with its own region so that areas in front hide the lines behind them. */}
      {outline ? (
        <Path
          d={d}
          fill="none"
          stroke={outline}
          strokeWidth={OUTLINE_WIDTH}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      ) : null}
    </G>
  );
});

const DetailLayer = React.memo(function OutlineLayer({
  template,
  color,
}: {
  template: ColoringTemplate;
  color: string;
}) {
  return (
    <G>
      {template.lines.map((d, idx) => (
        <Path
          key={`line-${idx}`}
          d={d}
          fill="none"
          stroke={color}
          strokeWidth={OUTLINE_WIDTH}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {template.dots.map((d, idx) => (
        <Path key={`dot-${idx}`} d={d} fill={color} />
      ))}
    </G>
  );
});

export const DrawingSvg = React.memo(function DrawingSvg({
  template,
  size,
  mode,
  actions = NO_ACTIONS,
  live = null,
}: DrawingSvgProps) {
  // Clip ids share one namespace per web page, so every instance needs its own prefix.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const state = useMemo(() => deriveRenderState(actions), [actions]);
  const isPaint = mode === 'paint';
  const isShadow = mode === 'shadow';

  const outlineColor = isShadow ? SHADOW_COLOR : OUTLINE_COLOR;

  const fillFor = (regionId: string, sample: string): string => {
    if (isPaint) return state.fills[regionId] ?? PAPER_COLOR;
    if (mode === 'sample') return sample;
    if (isShadow) return SHADOW_COLOR;
    return PAPER_COLOR;
  };

  const liveFor = (regionId: string): StrokeAction | null =>
    live && live.region === regionId ? live : null;

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${CANVAS_SIZE} ${CANVAS_SIZE}`}>
      {isPaint ? (
        <Defs>
          {template.regions.map((region) => (
            <ClipPath key={region.id} id={`${uid}-${region.id}`}>
              <Path d={region.d} />
            </ClipPath>
          ))}
        </Defs>
      ) : null}

      {isShadow ? null : (
        <RegionLayer
          d={BACKGROUND_PATH}
          fill={isPaint ? (state.fills[BACKGROUND_REGION_ID] ?? PAPER_COLOR) : PAPER_COLOR}
          strokes={state.regionStrokes[BACKGROUND_REGION_ID] ?? emptyStrokes()}
          live={liveFor(BACKGROUND_REGION_ID)}
          clipId={null}
          outline={null}
        />
      )}

      {(isShadow ? template.regions.filter((r) => !r.scenery) : template.regions).map((region) => (
        <RegionLayer
          key={region.id}
          d={region.d}
          fill={fillFor(region.id, region.sample)}
          strokes={state.regionStrokes[region.id] ?? emptyStrokes()}
          live={liveFor(region.id)}
          clipId={isPaint ? `${uid}-${region.id}` : null}
          outline={outlineColor}
        />
      ))}

      {isPaint ? (
        <G>
          {state.freeStrokes.map((stroke, idx) => (
            <StrokePath key={idx} stroke={stroke} />
          ))}
          {live && live.region === null ? <StrokePath stroke={live} /> : null}
        </G>
      ) : null}

      <DetailLayer template={template} color={outlineColor} />
    </Svg>
  );
});
