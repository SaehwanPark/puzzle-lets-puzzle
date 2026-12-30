import type { FloorDef } from '../domain/run/run-types';

/**
 * [PROVISIONAL / Gemini 제안] Slice 6a 3구역(11~15F) 런 구성.
 * 빛·어둠 속성 중심, 기존 방해 기믹 조합(새 방해 종류 없음).
 * 11F(draft_3) → 12F(bonus_choice) → 13F(중간보스·draft_3) → 14F(bonus_choice) → 15F(최종 보스·RUN_VICTORY).
 * 3D 적 모델은 Slice 6b 3구역 전용 하이폴리곤 GLB 3종을 사용한다.
 */
export const provisionalZone3Floors: readonly FloorDef[] = [
  {
    id: 'floor-11-roulette-lock-wire',
    floorNumber: 11,
    title: '순환 봉인망',
    enemyPresetId: 'lock_dark',
    // [PROVISIONAL / Slice 6c] 11F 진입 즉사 없이 3구역 곡선 보강 (17500 무기업 → 20500 + 4C↓ 2T)
    enemyMaxHp: 20500,
    reward: { kind: 'draft_3' },
    enemyNameOverride: '순환 심판체 (빛)',
    enemyAttrOverride: 'light',
    enemyGimmicksOverride: [{ kind: 'COMBO_ABSORB', threshold: 4, remainingTurns: 2 }],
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
          { row: 3, col: 3 },
        ],
        lockHp: 2,
      },
      {
        kind: 'wire',
        edges: [
          { a: { row: 1, col: 2 }, b: { row: 1, col: 3 } },
          { a: { row: 2, col: 2 }, b: { row: 2, col: 3 } },
        ],
        remainingTurns: 3,
      },
    ],
    initialTelegraphsOverride: [],
    hazardScriptOverride: [
      {
        kind: 'roulette',
        coords: [
          { row: 0, col: 2 },
          { row: 4, col: 3 },
        ],
        remainingTurns: 2,
        intervalMs: 1200,
      },
      {
        kind: 'lock',
        coords: [
          { row: 2, col: 0 },
          { row: 2, col: 5 },
        ],
        lockHp: 2,
      },
    ],
  },
  {
    id: 'floor-12-dark-cloud-poison',
    floorNumber: 12,
    title: '암막 독무',
    enemyPresetId: 'cloud_poison',
    // [PROVISIONAL / Slice 6c] 18500 → 21500
    enemyMaxHp: 21500,
    reward: { kind: 'bonus_choice' },
    enemyNameOverride: '암막 포식체 (암)',
    enemyAttrOverride: 'dark',
    enemyGimmicksOverride: [],
    initialHazardsOverride: [
      {
        kind: 'dark',
        coords: [
          { row: 0, col: 4 },
          { row: 0, col: 5 },
          { row: 1, col: 4 },
          { row: 1, col: 5 },
        ],
        durationTurns: 3,
      },
      {
        kind: 'cloud',
        coords: [
          { row: 1, col: 2 },
          { row: 1, col: 3 },
          { row: 2, col: 2 },
          { row: 2, col: 3 },
        ],
        remainingTurns: 3,
      },
      {
        kind: 'poison',
        coords: [
          { row: 2, col: 1 },
          { row: 3, col: 2 },
          { row: 3, col: 3 },
        ],
        remainingTurns: 3,
        stepDamage: 1,
      },
    ],
    initialTelegraphsOverride: [],
    hazardScriptOverride: [
      {
        kind: 'poison',
        coords: [
          { row: 0, col: 2 },
          { row: 1, col: 2 },
        ],
        remainingTurns: 2,
        stepDamage: 1,
      },
      {
        kind: 'dark',
        coords: [
          { row: 3, col: 0 },
          { row: 3, col: 1 },
        ],
        durationTurns: 2,
      },
    ],
  },
  {
    id: 'floor-13-midboss-combo-tape-void',
    floorNumber: 13,
    title: '경계 차단 중간보스',
    badge: 'mid_boss',
    enemyPresetId: 'combo_hazards',
    enemyMaxHp: 20000,
    reward: { kind: 'draft_3' },
    enemyNameOverride: '경계 차단기 (빛)',
    enemyAttrOverride: 'light',
    enemyGimmicksOverride: [
      { kind: 'COMBO_ABSORB', threshold: 4, remainingTurns: 2 },
      { kind: 'DAMAGE_VOID', threshold: 700, remainingTurns: 3 },
    ],
    initialHazardsOverride: [
      {
        kind: 'tape',
        coords: [
          { row: 1, col: 2 },
          { row: 2, col: 2 },
        ],
        remainingTurns: 3,
      },
      {
        kind: 'lock',
        coords: [
          { row: 0, col: 0 },
          { row: 4, col: 5 },
        ],
        lockHp: 2,
      },
      {
        kind: 'roulette',
        coords: [{ row: 2, col: 4 }],
        remainingTurns: 3,
        intervalMs: 1200,
      },
    ],
    initialTelegraphsOverride: [],
    hazardScriptOverride: [
      {
        kind: 'tape',
        coords: [
          { row: 3, col: 3 },
          { row: 3, col: 4 },
        ],
        remainingTurns: 2,
      },
      {
        kind: 'lock',
        coords: [
          { row: 1, col: 4 },
          { row: 1, col: 5 },
        ],
        lockHp: 2,
      },
    ],
  },
  {
    id: 'floor-14-absorb-wire-roulette',
    floorNumber: 14,
    title: '굴절 고압 회랑',
    enemyPresetId: 'tape_wire',
    // [PROVISIONAL / Slice 6c] 20500 → 23000
    enemyMaxHp: 23000,
    reward: { kind: 'bonus_choice' },
    enemyNameOverride: '굴절 중계체 (암)',
    enemyAttrOverride: 'dark',
    enemyGimmicksOverride: [{ kind: 'ATTRIBUTE_ABSORB', attr: 'light', remainingTurns: 2 }],
    initialHazardsOverride: [
      {
        kind: 'wire',
        edges: [
          { a: { row: 0, col: 1 }, b: { row: 0, col: 2 } },
          { a: { row: 1, col: 1 }, b: { row: 1, col: 2 } },
          { a: { row: 3, col: 4 }, b: { row: 4, col: 4 } },
        ],
        remainingTurns: 3,
      },
      {
        kind: 'roulette',
        coords: [
          { row: 2, col: 1 },
          { row: 2, col: 4 },
        ],
        remainingTurns: 3,
        intervalMs: 1200,
      },
    ],
    initialTelegraphsOverride: [],
    hazardScriptOverride: [
      {
        kind: 'roulette',
        coords: [
          { row: 1, col: 3 },
          { row: 3, col: 2 },
        ],
        remainingTurns: 2,
        intervalMs: 1200,
      },
    ],
  },
  {
    id: 'floor-15-final-boss',
    floorNumber: 15,
    title: '천칭 최종 보스',
    badge: 'boss',
    enemyPresetId: 'absorb_resolve',
    // [PROVISIONAL / Slice 6c] 최종 보스 존재감·2페이즈 진입률 보강 (24000 → 28000, 1페이즈 근성 50% 추가)
    enemyMaxHp: 28000,
    reward: { kind: 'none' },
    enemyNameOverride: '천칭 최종체 (빛)',
    enemyAttrOverride: 'light',
    enemyGimmicksOverride: [
      { kind: 'DAMAGE_VOID', threshold: 750, remainingTurns: 3 },
      { kind: 'COMBO_ABSORB', threshold: 4, remainingTurns: 2 },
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
        kind: 'lock',
        coords: [
          { row: 0, col: 0 },
          { row: 0, col: 1 },
        ],
        lockHp: 2,
      },
      {
        kind: 'wire',
        edges: [
          { a: { row: 1, col: 3 }, b: { row: 1, col: 4 } },
          { a: { row: 2, col: 3 }, b: { row: 2, col: 4 } },
        ],
        remainingTurns: 3,
      },
    ],
    initialTelegraphsOverride: [],
    hazardScriptOverride: [
      {
        kind: 'roulette',
        coords: [
          { row: 2, col: 2 },
          { row: 3, col: 4 },
        ],
        remainingTurns: 2,
        intervalMs: 1200,
      },
      {
        kind: 'lock',
        coords: [
          { row: 3, col: 0 },
          { row: 4, col: 0 },
        ],
        lockHp: 2,
      },
    ],
    phaseTransitionOverride: {
      id: 'zone3-final-phase-2',
      hpRatioThreshold: 0.5,
      attrChange: 'dark',
      nameChange: '천칭 최종체 (암)',
      gimmicksReplace: [
        { kind: 'ATTRIBUTE_ABSORB', attr: 'light', remainingTurns: 2 },
        { kind: 'COMBO_ABSORB', threshold: 5, remainingTurns: 2 },
      ],
      hazardSpecs: [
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
          kind: 'dark',
          coords: [
            { row: 0, col: 2 },
            { row: 0, col: 3 },
          ],
          durationTurns: 2,
        },
      ],
      hazardScriptReplace: [
        {
          kind: 'dark',
          coords: [
            { row: 3, col: 1 },
            { row: 3, col: 4 },
          ],
          durationTurns: 2,
        },
        {
          kind: 'roulette',
          coords: [
            { row: 1, col: 2 },
            { row: 3, col: 3 },
          ],
          remainingTurns: 2,
          intervalMs: 1200,
        },
      ],
    },
  },
];
