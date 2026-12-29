import type { FloorDef, RunBonusOption, RunConfig } from '../domain/run/run-types';
import { provisionalUnitEvolutions } from './evolutions';
import { PROVISIONAL_PARTY } from './parties';
import { provisionalUnitPool } from './units';

/**
 * [PROVISIONAL / Gemini 제안] Slice 3d 5층 미니 타워 구성.
 * 1F(드래프트) → 2F(보너스 2택) → 3F(중간보스·드래프트) → 4F(진화 A/B 분기) → 5F(보스·RUN_VICTORY).
 * 기존 샌드박스용 PROVISIONAL_ENEMY_PRESETS를 수정하지 않고 층별 override로 HP/기믹을 스케일한다.
 */
export const provisionalFloors: readonly FloorDef[] = [
  {
    id: 'floor-1-basic',
    floorNumber: 1,
    title: '기본 전투',
    enemyPresetId: 'basic',
    enemyMaxHp: 5000,
    reward: { kind: 'draft_3' },
  },
  {
    id: 'floor-2-lock-dark',
    floorNumber: 2,
    title: '잠금과 초암흑',
    enemyPresetId: 'lock_dark',
    enemyMaxHp: 6500,
    reward: { kind: 'bonus_choice' },
  },
  {
    id: 'floor-3-combo-hazards',
    floorNumber: 3,
    title: '콤보+방해 중간보스',
    badge: 'mid_boss',
    enemyPresetId: 'combo_hazards',
    enemyMaxHp: 8500,
    reward: { kind: 'draft_3' },
    enemyNameOverride: '공명 차단기 (암)',
    enemyGimmicksOverride: [{ kind: 'COMBO_ABSORB', threshold: 4, remainingTurns: 3 }],
  },
  {
    id: 'floor-4-tape-wire',
    floorNumber: 4,
    title: '테이프와 고압 전선',
    enemyPresetId: 'tape_wire',
    enemyMaxHp: 10000,
    reward: { kind: 'evolve_choice' }, // [PROVISIONAL] Slice 3d: 4F 진화 분기 ('bonus_choice'로 1줄 원복 가능)
  },
  {
    id: 'floor-5-absorb-resolve',
    floorNumber: 5,
    title: '흡수+근성 보스',
    badge: 'boss',
    enemyPresetId: 'absorb_resolve',
    enemyMaxHp: 12000,
    reward: { kind: 'none' },
  },
];

/**
 * [PROVISIONAL / Gemini 제안] Slice 3b-1 비드래프트 층 2택 보상 풀.
 * 회복은 maxPlayerHp 상한 내 적용, 공격력 +15%는 런 동안 누적된다.
 */
export const provisionalBonusPool: readonly RunBonusOption[] = [
  {
    id: 'bonus-heal-40',
    label: '응급 복구 +40%',
    description: '최대 HP의 40% 회복 (상한 초과 불가)',
    effect: { kind: 'HEAL_RATIO', ratio: 0.4 },
  },
  {
    id: 'bonus-atk-15',
    label: '전투 출력 +15%',
    description: '이번 런 동안 출전 파티 공격력 +15% 누적',
    effect: { kind: 'RUN_ATK_BOOST', rate: 0.15 },
  },
];

/**
 * [PROVISIONAL / Gemini 제안] Slice 3b-1 시작 로스터: 출전 4기 + 보관함 0기.
 * 1F 클리어 직후 첫 3중 택1로 5기째를 영입하며 2F 정찰부터 스왑이 열린다.
 * startingBenchIds 배열을 수정해 기존 4+2 시작으로 즉시 되돌릴 수 있다.
 */
export const PROVISIONAL_RUN_CONFIG: RunConfig = {
  floors: provisionalFloors,
  unitPool: provisionalUnitPool,
  bonusPool: provisionalBonusPool,
  startingRoster: PROVISIONAL_PARTY,
  startingActiveUnitIds: PROVISIONAL_PARTY.map((unit) => unit.id),
  startingBenchIds: [],
  maxActiveUnits: 4,
  maxBenchSize: null,
  interFloorHealRatio: 0.25,
  benchRestPrecharge: true,
  draftChoiceCount: 3,
  allowDraftSkip: false,
  skillKeyLabels: ['Q', 'W', 'E', 'R'],
  evolutionCatalog: provisionalUnitEvolutions,
};
