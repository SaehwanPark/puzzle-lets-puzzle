import type { FloorDef, RunBonusOption, RunConfig } from '../domain/run/run-types';
import { provisionalUnitEvolutions } from './evolutions';
import { provisionalZone3Floors } from './floors-zone3';
import { PROVISIONAL_PARTY } from './parties';
import { provisionalUnitPool } from './units';

/**
 * [PROVISIONAL / 사용자 결정 2026-12-29 16:35 ET 기반 Slice 6a] 15층 런 구성 (3구역 × 5층).
 * 1구역(1~5F): 1F(드래프트) → 2F(보너스) → 3F(중간보스·드래프트) → 4F(보너스) → 5F(보스·진화 A/B).
 * 2구역(6~10F): 6F(드래프트) → 7F(보너스) → 8F(중간보스·드래프트) → 9F(보너스) → 10F(보스·진화 A/B → 11F).
 * 3구역(11~15F): 11F(드래프트) → 12F(보너스) → 13F(중간보스·드래프트) → 14F(보너스) → 15F(최종 보스·RUN_VICTORY).
 * 기존 샌드박스용 PROVISIONAL_ENEMY_PRESETS를 수정하지 않고 층별 override와 기존 3D 모델 임시 매핑으로 구성한다.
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
    // [PROVISIONAL / Slice 5e] 5속성 균형 배치: 1F 드래프트 다음 층(불)으로 물 속성 유닛 유인 확보
    enemyNameOverride: '봉인 기체 (불)',
    enemyAttrOverride: 'fire',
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
    reward: { kind: 'bonus_choice' },
    // [PROVISIONAL / Slice 5e] 5속성 균형 배치: 3F 드래프트 다음 층(물)으로 목 속성 유닛 유인 확보
    enemyNameOverride: '고압 톱니기 (물)',
    enemyAttrOverride: 'water',
  },
  {
    id: 'floor-5-absorb-resolve',
    floorNumber: 5,
    title: '흡수+근성 보스',
    badge: 'boss',
    enemyPresetId: 'absorb_resolve',
    enemyMaxHp: 12000,
    reward: { kind: 'evolve_choice' },
  },
  {
    id: 'floor-6-roulette-lock',
    floorNumber: 6,
    title: '순환 봉인 구역',
    enemyPresetId: 'cloud_poison',
    enemyMaxHp: 11500,
    reward: { kind: 'draft_3' },
    enemyNameOverride: '위상 봉인체 (목)',
    enemyGimmicksOverride: [{ kind: 'DAMAGE_VOID', threshold: 650, remainingTurns: 2 }],
    initialHazardsOverride: [
      {
        kind: 'roulette',
        coords: [
          { row: 1, col: 4 },
          { row: 3, col: 1 },
        ],
        remainingTurns: 3,
        intervalMs: 1200,
      },
      {
        kind: 'lock',
        coords: [
          { row: 1, col: 1 },
          { row: 2, col: 2 },
        ],
        lockHp: 2,
      },
    ],
    initialTelegraphsOverride: [],
    hazardScriptOverride: [
      {
        kind: 'roulette',
        coords: [
          { row: 2, col: 3 },
          { row: 3, col: 4 },
        ],
        remainingTurns: 2,
        intervalMs: 1200,
      },
      {
        kind: 'lock',
        coords: [
          { row: 0, col: 2 },
          { row: 4, col: 3 },
        ],
        lockHp: 2,
      },
    ],
  },
  {
    id: 'floor-7-damage-void',
    floorNumber: 7,
    title: '무효 장갑',
    enemyPresetId: 'damage_void',
    enemyMaxHp: 13000,
    reward: { kind: 'bonus_choice' },
    // [PROVISIONAL / Slice 5e] 5속성 균형 배치: 6F 드래프트 다음 층(목)으로 불 속성 유닛 유인 확보
    enemyNameOverride: '장갑 중추체 (목)',
    enemyAttrOverride: 'wood',
    enemyGimmicksOverride: [
      { kind: 'DAMAGE_VOID', threshold: 550, remainingTurns: 3 },
      { kind: 'COMBO_ABSORB', threshold: 4, remainingTurns: 2 },
    ],
  },
  {
    id: 'floor-8-roulette-wire-cloud',
    floorNumber: 8,
    title: '순환 고압 망',
    badge: 'mid_boss',
    enemyPresetId: 'lock_dark',
    enemyMaxHp: 14500,
    reward: { kind: 'draft_3' },
    enemyNameOverride: '회로 중계체 (암)',
    enemyGimmicksOverride: [{ kind: 'ATTRIBUTE_ABSORB', attr: 'water', remainingTurns: 2 }],
    initialHazardsOverride: [
      {
        kind: 'roulette',
        coords: [
          { row: 2, col: 1 },
          { row: 2, col: 4 },
        ],
        remainingTurns: 3,
        intervalMs: 1200,
      },
      {
        kind: 'wire',
        edges: [
          { a: { row: 1, col: 2 }, b: { row: 1, col: 3 } },
          { a: { row: 2, col: 2 }, b: { row: 2, col: 3 } },
          { a: { row: 3, col: 2 }, b: { row: 3, col: 3 } },
        ],
        remainingTurns: 3,
      },
      {
        kind: 'cloud',
        coords: [
          { row: 0, col: 4 },
          { row: 0, col: 5 },
          { row: 1, col: 4 },
          { row: 1, col: 5 },
        ],
        remainingTurns: 3,
      },
    ],
    initialTelegraphsOverride: [],
    hazardScriptOverride: [
      {
        kind: 'roulette',
        coords: [
          { row: 1, col: 0 },
          { row: 3, col: 5 },
        ],
        remainingTurns: 2,
        intervalMs: 1200,
      },
      {
        kind: 'cloud',
        coords: [
          { row: 3, col: 0 },
          { row: 3, col: 1 },
        ],
        remainingTurns: 2,
      },
    ],
  },
  {
    id: 'floor-9-tape-wire',
    floorNumber: 9,
    title: '고압 절연망',
    enemyPresetId: 'tape_wire',
    // [PROVISIONAL / Slice 5d] 16000·5콤/3T에서 WORST 9.50T(10F 보스 5.95T 역전) → 13000·4콤/2T로 보정
    enemyMaxHp: 13000,
    reward: { kind: 'bonus_choice' },
    enemyNameOverride: '절연 과부하체 (빛)',
    enemyGimmicksOverride: [{ kind: 'COMBO_ABSORB', threshold: 4, remainingTurns: 2 }],
  },
  {
    id: 'floor-10-zone2-boss',
    floorNumber: 10,
    title: '복합 제어 보스',
    badge: 'boss',
    enemyPresetId: 'combo_hazards',
    enemyMaxHp: 18000,
    reward: { kind: 'evolve_choice' },
    enemyNameOverride: '과부하 거상 (암)',
    enemyAttrOverride: 'dark',
    enemyGimmicksOverride: [
      { kind: 'DAMAGE_VOID', threshold: 700, remainingTurns: 3 },
      { kind: 'RESOLVE', minHpRatio: 0.5 },
    ],
    initialHazardsOverride: [
      {
        kind: 'roulette',
        coords: [
          { row: 0, col: 3 },
          { row: 4, col: 1 },
        ],
        remainingTurns: 3,
        intervalMs: 1200,
      },
      {
        kind: 'tape',
        coords: [
          { row: 1, col: 2 },
          { row: 2, col: 2 },
        ],
        remainingTurns: 3,
      },
      {
        kind: 'wire',
        edges: [
          { a: { row: 1, col: 3 }, b: { row: 1, col: 4 } },
          { a: { row: 2, col: 3 }, b: { row: 2, col: 4 } },
        ],
        remainingTurns: 3,
      },
      {
        kind: 'poison',
        // [PROVISIONAL / Slice 6c] 중앙 테이프·전선 봉쇄선 직하 독 통로((3,2)-(3,3)) 해소 → 외곽 하단 배치
        coords: [
          { row: 4, col: 0 },
          { row: 4, col: 2 },
        ],
        remainingTurns: 3,
        stepDamage: 1,
      },
      {
        kind: 'lock',
        coords: [
          { row: 0, col: 0 },
          { row: 0, col: 1 },
        ],
        lockHp: 2,
      },
      {
        kind: 'cloud',
        coords: [
          { row: 3, col: 3 },
          { row: 3, col: 4 },
        ],
        remainingTurns: 2,
      },
      {
        kind: 'dark',
        coords: [{ row: 4, col: 4 }],
        durationTurns: 3,
      },
    ],
    // [PROVISIONAL / Slice 6c] combo_hazards 스크립트(중앙 전선·테이프·독 누적) 대신 10F 전용 외곽 순환 스크립트 적용
    hazardScriptOverride: [
      {
        kind: 'roulette',
        coords: [
          { row: 1, col: 1 },
          { row: 3, col: 4 },
        ],
        remainingTurns: 2,
        intervalMs: 1200,
      },
      {
        kind: 'lock',
        coords: [
          { row: 0, col: 2 },
          { row: 4, col: 3 },
        ],
        lockHp: 2,
      },
      {
        kind: 'poison',
        coords: [
          { row: 0, col: 4 },
          { row: 0, col: 5 },
        ],
        remainingTurns: 2,
        stepDamage: 1,
      },
    ],
  },
  ...provisionalZone3Floors,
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
