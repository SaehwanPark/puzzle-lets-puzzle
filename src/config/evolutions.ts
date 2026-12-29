import type { UnitEvolutionCatalog } from '../domain/run/run-evolution';
import { PROVISIONAL_CONTROL_EVOLUTIONS } from './evolutions-control';
import { PROVISIONAL_CORE_EVOLUTIONS } from './evolutions-core';
import { PROVISIONAL_EXTRA_EVOLUTIONS_A } from './evolutions-extra-a';
import { PROVISIONAL_EXTRA_EVOLUTIONS_B } from './evolutions-extra-b';
import { PROVISIONAL_NEW_EVOLUTIONS_A } from './evolutions-new-a';
import { PROVISIONAL_NEW_EVOLUTIONS_B } from './evolutions-new-b';
import { PROVISIONAL_STARTER_EVOLUTIONS } from './evolutions-starters';

/**
 * [PROVISIONAL / Gemini 제안] Slice 5b 임시 16기 A/B 진화 분기 데이터(총 32종).
 * A분기 = 고점 특화(배수·연장·쿨다운 강화), B분기 = 약점 보완·역할 전환(속성/스킬/리더 피벗).
 * 32종 전부 표준 3콤보 이상 입력 4종에서 리더 배수 ≥ 1.8x를 유지한다.
 */
export const provisionalUnitEvolutions: UnitEvolutionCatalog = {
  ...PROVISIONAL_STARTER_EVOLUTIONS,
  ...PROVISIONAL_CORE_EVOLUTIONS,
  ...PROVISIONAL_CONTROL_EVOLUTIONS,
  ...PROVISIONAL_EXTRA_EVOLUTIONS_A,
  ...PROVISIONAL_EXTRA_EVOLUTIONS_B,
  ...PROVISIONAL_NEW_EVOLUTIONS_A,
  ...PROVISIONAL_NEW_EVOLUTIONS_B,
};
