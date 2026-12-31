import type {
  BoardDimensions,
  EnemyGimmick,
  EnemyPresetConfig,
  HazardSpec,
  OrbColor,
} from '../domain/types';

export type TutorialDrillId =
  | 'lock'
  | 'dark'
  | 'cloud'
  | 'poison'
  | 'tape'
  | 'wire'
  | 'roulette'
  | 'combo_absorb'
  | 'damage_void'
  | 'attr_absorb'
  | 'resolve';

export interface TutorialDrill {
  readonly id: TutorialDrillId;
  readonly group: 'board' | 'combat';
  readonly label: string;
  readonly hint: string;
  readonly colors5x6: readonly (readonly OrbColor[])[];
  readonly hazards: readonly HazardSpec[];
  readonly gimmicks: readonly EnemyGimmick[];
  readonly enemyHp: number;
  readonly enemyAttr: EnemyPresetConfig['attr'];
}

const FILL: OrbColor = 'wood';

function padBoard(
  colors5x6: readonly (readonly OrbColor[])[],
  dims: BoardDimensions,
): OrbColor[][] {
  const rows: OrbColor[][] = [];
  for (let r = 0; r < dims.rows; r += 1) {
    const src = colors5x6[r] ?? [];
    const row: OrbColor[] = [];
    for (let c = 0; c < dims.cols; c += 1) {
      row.push(src[c] ?? FILL);
    }
    rows.push(row);
  }
  return rows;
}

export function tutorialBoardColors(
  drill: TutorialDrill,
  dims: BoardDimensions,
): readonly (readonly OrbColor[])[] {
  const padded = padBoard(drill.colors5x6, dims);
  if (drill.id === 'resolve' && dims.rows >= 6) {
    const next = padded.map((row) => [...row]);
    const last = next[5];
    if (last) last[0] = 'heal';
    return next;
  }
  return padded;
}

export const TUTORIAL_DRILLS: readonly TutorialDrill[] = [
  {
    id: 'lock',
    group: 'board',
    label: '잠금',
    hint: 'L자 또는 우클릭 회전 2회',
    enemyHp: 700,
    enemyAttr: 'dark',
    gimmicks: [],
    hazards: [
      {
        kind: 'lock',
        coords: [
          { row: 1, col: 1 },
          { row: 1, col: 2 },
          { row: 2, col: 1 },
        ],
        lockHp: 2,
      },
    ],
    colors5x6: [
      ['fire', 'water', 'wood', 'light', 'dark', 'heal'],
      ['water', 'fire', 'wood', 'light', 'heal', 'dark'],
      ['wood', 'light', 'fire', 'water', 'dark', 'heal'],
      ['light', 'dark', 'heal', 'fire', 'water', 'wood'],
      ['heal', 'wood', 'dark', 'water', 'fire', 'light'],
    ],
  },
  {
    id: 'dark',
    group: 'board',
    label: '초암흑',
    hint: '십자 매칭',
    enemyHp: 700,
    enemyAttr: 'dark',
    gimmicks: [],
    hazards: [
      {
        kind: 'dark',
        coords: [
          { row: 0, col: 4 },
          { row: 0, col: 5 },
          { row: 1, col: 4 },
        ],
        durationTurns: 8,
      },
    ],
    colors5x6: [
      ['fire', 'water', 'wood', 'light', 'dark', 'heal'],
      ['water', 'wood', 'light', 'heal', 'dark', 'fire'],
      ['wood', 'light', 'heal', 'fire', 'water', 'dark'],
      ['light', 'heal', 'fire', 'water', 'wood', 'light'],
      ['heal', 'fire', 'water', 'wood', 'dark', 'heal'],
    ],
  },
  {
    id: 'cloud',
    group: 'board',
    label: '구름',
    hint: '커서 주변 3×3 투시',
    enemyHp: 650,
    enemyAttr: 'wood',
    gimmicks: [],
    hazards: [
      {
        kind: 'cloud',
        coords: [
          { row: 1, col: 2 },
          { row: 1, col: 3 },
          { row: 2, col: 2 },
          { row: 2, col: 3 },
        ],
        remainingTurns: 8,
      },
    ],
    colors5x6: [
      ['fire', 'water', 'wood', 'light', 'dark', 'heal'],
      ['water', 'wood', 'light', 'heal', 'fire', 'dark'],
      ['wood', 'light', 'heal', 'fire', 'water', 'dark'],
      ['light', 'heal', 'fire', 'water', 'wood', 'light'],
      ['heal', 'fire', 'water', 'wood', 'dark', 'heal'],
    ],
  },
  {
    id: 'poison',
    group: 'board',
    label: '독',
    hint: 'Space 부유 또는 붓질',
    enemyHp: 650,
    enemyAttr: 'wood',
    gimmicks: [],
    hazards: [
      {
        kind: 'poison',
        coords: [
          { row: 2, col: 2 },
          { row: 2, col: 3 },
        ],
        remainingTurns: 8,
        stepDamage: 1,
      },
    ],
    colors5x6: [
      ['fire', 'water', 'wood', 'light', 'dark', 'heal'],
      ['water', 'wood', 'light', 'heal', 'fire', 'dark'],
      ['wood', 'light', 'heal', 'fire', 'water', 'dark'],
      ['light', 'heal', 'fire', 'water', 'wood', 'light'],
      ['heal', 'fire', 'water', 'wood', 'dark', 'heal'],
    ],
  },
  {
    id: 'tape',
    group: 'board',
    label: '테이프',
    hint: 'Space 부유로 통과',
    enemyHp: 650,
    enemyAttr: 'light',
    gimmicks: [],
    hazards: [
      {
        kind: 'tape',
        coords: [
          { row: 2, col: 2 },
          { row: 2, col: 3 },
        ],
        remainingTurns: 8,
      },
    ],
    colors5x6: [
      ['fire', 'water', 'wood', 'light', 'dark', 'heal'],
      ['water', 'wood', 'light', 'heal', 'fire', 'dark'],
      ['wood', 'light', 'heal', 'fire', 'water', 'dark'],
      ['light', 'heal', 'fire', 'water', 'wood', 'light'],
      ['heal', 'fire', 'water', 'wood', 'dark', 'heal'],
    ],
  },
  {
    id: 'wire',
    group: 'board',
    label: '전선',
    hint: 'Space 부유로 통과',
    enemyHp: 650,
    enemyAttr: 'light',
    gimmicks: [],
    hazards: [
      {
        kind: 'wire',
        edges: [
          { a: { row: 1, col: 2 }, b: { row: 1, col: 3 } },
          { a: { row: 2, col: 2 }, b: { row: 2, col: 3 } },
        ],
        remainingTurns: 8,
      },
    ],
    colors5x6: [
      ['fire', 'water', 'wood', 'light', 'dark', 'heal'],
      ['water', 'wood', 'light', 'heal', 'fire', 'dark'],
      ['wood', 'light', 'heal', 'fire', 'water', 'dark'],
      ['light', 'heal', 'fire', 'water', 'wood', 'light'],
      ['heal', 'fire', 'water', 'wood', 'dark', 'heal'],
    ],
  },
  {
    id: 'roulette',
    group: 'board',
    label: '룰렛',
    hint: '원하는 색이 뜰 때 집기',
    enemyHp: 650,
    enemyAttr: 'wood',
    gimmicks: [],
    hazards: [
      {
        kind: 'roulette',
        coords: [
          { row: 1, col: 4 },
          { row: 3, col: 1 },
        ],
        remainingTurns: 8,
        intervalMs: 1200,
      },
    ],
    colors5x6: [
      ['fire', 'water', 'wood', 'light', 'dark', 'heal'],
      ['water', 'wood', 'light', 'heal', 'fire', 'dark'],
      ['wood', 'light', 'heal', 'fire', 'water', 'dark'],
      ['light', 'heal', 'fire', 'water', 'wood', 'light'],
      ['heal', 'fire', 'water', 'wood', 'dark', 'heal'],
    ],
  },
  {
    id: 'combo_absorb',
    group: 'combat',
    label: '콤보 흡수',
    hint: '4콤보 이상',
    enemyHp: 900,
    enemyAttr: 'light',
    hazards: [],
    gimmicks: [{ kind: 'COMBO_ABSORB', threshold: 4, remainingTurns: 8 }],
    colors5x6: [
      ['fire', 'fire', 'water', 'wood', 'light', 'dark'],
      ['water', 'wood', 'light', 'dark', 'heal', 'fire'],
      ['wood', 'light', 'dark', 'heal', 'fire', 'water'],
      ['light', 'dark', 'heal', 'fire', 'water', 'wood'],
      ['heal', 'fire', 'water', 'wood', 'dark', 'heal'],
    ],
  },
  {
    id: 'damage_void',
    group: 'combat',
    label: '대미지 무효',
    hint: '3×3 또는 낮은 피해',
    enemyHp: 800,
    enemyAttr: 'dark',
    hazards: [],
    gimmicks: [{ kind: 'DAMAGE_VOID', threshold: 350, remainingTurns: 8 }],
    colors5x6: [
      ['fire', 'fire', 'fire', 'wood', 'light', 'dark'],
      ['fire', 'fire', 'fire', 'light', 'dark', 'heal'],
      ['fire', 'fire', 'fire', 'dark', 'heal', 'water'],
      ['water', 'wood', 'light', 'heal', 'water', 'wood'],
      ['heal', 'dark', 'water', 'wood', 'light', 'heal'],
    ],
  },
  {
    id: 'attr_absorb',
    group: 'combat',
    label: '속성 흡수',
    hint: '흡수 색을 피하거나 다른 색으로',
    enemyHp: 750,
    enemyAttr: 'water',
    hazards: [],
    gimmicks: [{ kind: 'ATTRIBUTE_ABSORB', attr: 'fire', remainingTurns: 8 }],
    colors5x6: [
      ['water', 'water', 'water', 'wood', 'light', 'dark'],
      ['wood', 'light', 'dark', 'heal', 'water', 'wood'],
      ['light', 'dark', 'heal', 'water', 'wood', 'light'],
      ['dark', 'heal', 'water', 'wood', 'light', 'dark'],
      ['heal', 'wood', 'light', 'dark', 'heal', 'water'],
    ],
  },
  {
    id: 'resolve',
    group: 'combat',
    label: '근성',
    hint: '세로 회복 1줄',
    enemyHp: 700,
    enemyAttr: 'fire',
    hazards: [],
    gimmicks: [{ kind: 'RESOLVE', minHpRatio: 0.5 }],
    colors5x6: [
      ['heal', 'fire', 'water', 'wood', 'light', 'dark'],
      ['heal', 'water', 'wood', 'light', 'dark', 'heal'],
      ['heal', 'wood', 'light', 'dark', 'heal', 'fire'],
      ['heal', 'light', 'dark', 'heal', 'fire', 'water'],
      ['heal', 'dark', 'heal', 'fire', 'water', 'wood'],
    ],
  },
];

export function getTutorialDrill(id: TutorialDrillId): TutorialDrill {
  const found = TUTORIAL_DRILLS.find((drill) => drill.id === id);
  if (!found) {
    throw new Error(`Unknown tutorial drill: ${id}`);
  }
  return found;
}

export function tutorialEnemyPreset(drill: TutorialDrill): EnemyPresetConfig {
  return {
    id: `tutorial-${drill.id}`,
    label: drill.label,
    name: `연습 ${drill.label}`,
    attr: drill.enemyAttr,
    maxHp: drill.enemyHp,
    defense: 8,
    attackIntervalTurns: 4,
    attackDamage: 6,
    gimmicks: drill.gimmicks.map((gimmick) => ({ ...gimmick })),
    initialHazards: drill.hazards,
    initialTelegraphs: [],
    hazardScript: [],
  };
}
