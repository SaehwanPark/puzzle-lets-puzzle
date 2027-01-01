/**
 * Player-tunable drag stabilization ratios, expressed as fractions of a board cell.
 * Lower values make held orb movement react earlier; higher values require more travel.
 */
export interface InputStabilitySettings {
  /** Fraction of a cell the pointer must travel on the dominant axis before a step counts. */
  readonly axisStepRatio: number;
  /** Fraction of a cell the pointer must retreat toward the previous cell to undo a step. */
  readonly reverseHysteresisRatio: number;
  /** Lead the other axis must build before the active step axis can switch. */
  readonly axisSwitchHysteresisRatio: number;
}

export interface RatioSliderRange {
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

export const INPUT_STABILITY_RANGES: Readonly<
  Record<keyof InputStabilitySettings, RatioSliderRange>
> = {
  axisStepRatio: { min: 0.2, max: 0.6, step: 0.05 },
  reverseHysteresisRatio: { min: 0.0, max: 0.5, step: 0.05 },
  axisSwitchHysteresisRatio: { min: 0.0, max: 0.4, step: 0.05 },
};

export const DEFAULT_INPUT_STABILITY: InputStabilitySettings = {
  axisStepRatio: 0.4,
  reverseHysteresisRatio: 0.25,
  axisSwitchHysteresisRatio: 0.15,
};

export const INPUT_STABILITY_LABELS: Readonly<Record<keyof InputStabilitySettings, string>> = {
  axisStepRatio: '스텝 임계값',
  reverseHysteresisRatio: '역방향 히스테리시스',
  axisSwitchHysteresisRatio: '축 전환 여유',
};

function clampRatio(value: number, range: RatioSliderRange, fallback: number): number {
  if (!Number.isFinite(value)) {
    return fallback;
  }
  const stepped = Math.round(value / range.step) * range.step;
  const clamped = Math.min(range.max, Math.max(range.min, stepped));
  // Avoid floating-point residue like 0.30000000000000004 so readouts stay clean.
  return Number(clamped.toFixed(2));
}

export function clampInputStability(
  settings: Partial<InputStabilitySettings>,
): InputStabilitySettings {
  const fallback = DEFAULT_INPUT_STABILITY;
  return {
    axisStepRatio: clampRatio(
      settings.axisStepRatio ?? fallback.axisStepRatio,
      INPUT_STABILITY_RANGES.axisStepRatio,
      fallback.axisStepRatio,
    ),
    reverseHysteresisRatio: clampRatio(
      settings.reverseHysteresisRatio ?? fallback.reverseHysteresisRatio,
      INPUT_STABILITY_RANGES.reverseHysteresisRatio,
      fallback.reverseHysteresisRatio,
    ),
    axisSwitchHysteresisRatio: clampRatio(
      settings.axisSwitchHysteresisRatio ?? fallback.axisSwitchHysteresisRatio,
      INPUT_STABILITY_RANGES.axisSwitchHysteresisRatio,
      fallback.axisSwitchHysteresisRatio,
    ),
  };
}

export function formatStabilityCellRatio(ratio: number): string {
  return `${ratio.toFixed(2)}칸`;
}
