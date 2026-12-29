import type { EnemyPresetConfig } from '../domain/types';
import { PROVISIONAL_CORE_ENEMY_PRESETS } from './enemies-core';
import { PROVISIONAL_HAZARD_ENEMY_PRESETS_A } from './enemies-hazards-a';
import { PROVISIONAL_HAZARD_ENEMY_PRESETS_B } from './enemies-hazards-b';

/**
 * [PROVISIONAL] Slice 2a/2b/2e 전투형 적 기믹 검증용 프리셋.
 * Slice 2e: 기존 HP(1800~3000)에서 BASELINE/SKILLED 1턴 킬이 57~64% 발생해 측정이 왜곡되므로,
 * 비절단 5턴 DPS 기준 약 3~5턴 전투가 되도록 임시 maxHp만 조정했다(방어·기믹·배치·패널티 미변경).
 */
export const PROVISIONAL_ENEMY_PRESETS: readonly EnemyPresetConfig[] = [
  ...PROVISIONAL_CORE_ENEMY_PRESETS,
  ...PROVISIONAL_HAZARD_ENEMY_PRESETS_A,
  ...PROVISIONAL_HAZARD_ENEMY_PRESETS_B,
];
