import type { FloorDef, RunConfig, RunZone } from '../domain/run/run-types';
import type {
  AttackCycle,
  Attribute,
  EncounterDef,
  EnemyFigure,
  EnemySpawn,
  EnemyGimmick,
  HazardSpec,
  TelegraphedBoardHazard,
} from '../domain/types';
import type { DifficultyId } from './session-options';
import { PROVISIONAL_RUN_CONFIG } from './floors';

// [PROVISIONAL] A zone has its own progression number and may reuse a lighting pack.
export const stoneGallery = {
  index: 1,
  name: '석조 회랑',
  theme: 'stone',
  backdrop: 'gallery',
} as const satisfies RunZone;

const recruit = { kind: 'draft_3', fallback: 'bonus_choice' } as const;
const bonus = { kind: 'bonus_choice' } as const;
const evolve = { kind: 'evolve_choice' } as const;

type Scale<T> = readonly [easy: T, normal: T, hard: T];
type Pressure = readonly [damage: number, interval: number];
type Obstruction = {
  readonly initial?: readonly HazardSpec[];
  readonly warnings?: readonly TelegraphedBoardHazard[];
};
interface Actor {
  readonly figure: EnemyFigure;
  readonly name: string;
  readonly attr: Attribute;
  readonly hp: Scale<number>;
  readonly defense?: Scale<number>;
  readonly hits: Scale<Pressure>;
  readonly cycle?: Scale<AttackCycle>;
  readonly gimmicks?: Partial<Record<DifficultyId, readonly EnemyGimmick[]>>;
  readonly obstacles?: Partial<Record<DifficultyId, Obstruction>>;
}
interface Scene {
  readonly id: string;
  readonly title: string;
  readonly badge?: NonNullable<FloorDef['badge']>;
  readonly briefing?: string | Partial<Record<DifficultyId, string>>;
  readonly reward: FloorDef['reward'];
  readonly restHeal?: number;
  readonly enemies: readonly [Actor] | readonly [Actor, Actor];
}

const nearLock: HazardSpec = { kind: 'lock', coords: [{ row: 1, col: 1 }], lockHp: 1 };
const farLock: HazardSpec = { kind: 'lock', coords: [{ row: 3, col: 4 }], lockHp: 1 };
const wire = { a: { row: 1, col: 1 }, b: { row: 1, col: 2 } };
const returnWire = { a: { row: 3, col: 3 }, b: { row: 3, col: 4 } };
const rank: Record<DifficultyId, 0 | 1 | 2> = { easy: 0, normal: 1, hard: 2 };

// Reuse shapes across roles. Damage clocks, finite defenses and board interference
// are authored separately; no difficulty transform of the legacy presets runs here.
function projectActor(actor: Actor, level: DifficultyId, slot: string): EnemySpawn {
  const i = rank[level];
  const [attackDamage, attackIntervalTurns] = actor.hits[i];
  const cycle = actor.cycle?.[i];
  const obstacle = actor.obstacles?.[level];
  return {
    id: slot,
    figure: actor.figure,
    preset: {
      id: slot,
      label: actor.name,
      name: actor.name,
      attr: actor.attr,
      maxHp: actor.hp[i],
      defense: actor.defense?.[i] ?? 0,
      attackDamage,
      attackIntervalTurns,
      ...(cycle ? { attackCycle: cycle } : {}),
      gimmicks: actor.gimmicks?.[level] ?? [],
      initialHazards: obstacle?.initial ?? [],
      initialTelegraphs: obstacle?.warnings ?? [],
    },
  };
}

const lessons: readonly Scene[] = [
  {
    id: 'threshold',
    title: '첫 불꽃',
    reward: recruit,
    enemies: [
      {
        name: '석재 파수기',
        figure: 'keystone',
        attr: 'wood',
        hp: [950, 1700, 2350],
        hits: [
          [5, 3],
          [9, 2],
          [14, 2],
        ],
      },
    ],
  },
  {
    id: 'latch',
    title: '봉인의 날개',
    reward: bonus,
    briefing: {
      normal: '잠긴 드롭도 움직이고 맞출 수 있습니다. L자로 잠금을 모두 풉니다.',
      hard: '잠금은 변환을 막습니다. L자로 잠금을 모두 풀 수 있습니다.',
    },
    enemies: [
      {
        name: '봉인 기체',
        figure: 'patrol',
        attr: 'fire',
        hp: [1150, 2100, 3200],
        hits: [
          [6, 3],
          [11, 2],
          [16, 2],
        ],
        obstacles: { normal: { initial: [nearLock] }, hard: { initial: [nearLock, farLock] } },
      },
    ],
  },
  {
    id: 'watch',
    title: '엇갈린 경계',
    reward: recruit,
    briefing: '왼쪽이 먼저 공격합니다. 4개 직선은 두 적, 5개 이상 연결은 전체를 공격합니다.',
    enemies: [
      {
        name: '불꽃 초계기',
        figure: 'patrol',
        attr: 'fire',
        hp: [550, 1150, 1600],
        hits: [
          [2, 1],
          [4, 1],
          [6, 1],
        ],
      },
      {
        name: '숲 파수기',
        figure: 'keystone',
        attr: 'wood',
        hp: [800, 1650, 2400],
        hits: [
          [5, 2],
          [9, 2],
          [13, 2],
        ],
      },
    ],
  },
  {
    id: 'shield',
    title: '마지막 한 겹',
    reward: bonus,
    briefing: {
      easy: '방어가 낮습니다. 주속성 한 묶음부터 노리세요.',
      normal: '근성으로 1 HP가 남으면 다음 공격으로 마무리하세요. 세로 회복 한 줄도 유효합니다.',
      hard: '세로 회복 한 줄로 추가타를 내거나, 근성 기준 아래로 깎고 마무리하세요.',
    },
    enemies: [
      {
        name: '회랑 방패',
        figure: 'gate',
        attr: 'water',
        hp: [1450, 3100, 4600],
        defense: [5, 28, 52],
        hits: [
          [7, 3],
          [13, 2],
          [17, 2],
        ],
        gimmicks: {
          normal: [{ kind: 'RESOLVE', minHpRatio: 0.6 }],
          hard: [{ kind: 'RESOLVE', minHpRatio: 0.45 }],
        },
      },
    ],
  },
  {
    id: 'sluice',
    title: '회랑의 석문',
    badge: 'mid_boss',
    reward: evolve,
    enemies: [
      {
        name: '회랑의 석문',
        figure: 'gate',
        attr: 'light',
        hp: [2150, 5100, 7900],
        hits: [
          [6, 1],
          [12, 1],
          [16, 1],
        ],
        cycle: [
          { chargeTurns: 3, heavyDamage: 18, openingTurns: 3, heavyLeavesOneHp: true },
          { chargeTurns: 2, heavyDamage: 34, openingTurns: 2, heavyLeavesOneHp: false },
          { chargeTurns: 2, heavyDamage: 66, openingTurns: 1, heavyLeavesOneHp: false },
        ],
      },
    ],
  },
  {
    id: 'relic',
    title: '흩어진 유물',
    badge: 'rest',
    reward: recruit,
    restHeal: 0.5,
    briefing: '첫 진화를 시험해 보세요. 승리하면 최대 HP의 50%를 회복하고 영입합니다.',
    enemies: [
      {
        name: '유물 초계기',
        figure: 'patrol',
        attr: 'wood',
        hp: [780, 1500, 2300],
        hits: [
          [3, 4],
          [7, 3],
          [9, 3],
        ],
      },
    ],
  },
  {
    id: 'floodgate',
    title: '두 개의 수문',
    reward: bonus,
    briefing: {
      easy: '공격까지 남은 턴을 보고 먼저 쓰러뜨릴 적을 고르세요.',
      normal: '봉인 초계기를 먼저 격파하면 잠금 예고를 취소할 수 있습니다.',
      hard: '두 적의 잠금이 다른 턴에 도착합니다. 먼저 격파할 쪽을 고르세요.',
    },
    enemies: [
      {
        name: '봉인 초계기',
        figure: 'patrol',
        attr: 'water',
        hp: [800, 1550, 2350],
        hits: [
          [4, 2],
          [8, 2],
          [12, 2],
        ],
        obstacles: {
          normal: { warnings: [{ id: 'seal', turnsUntilApply: 2, hazard: nearLock }] },
          hard: { warnings: [{ id: 'seal', turnsUntilApply: 1, hazard: nearLock }] },
        },
      },
      {
        name: '수문 파수기',
        figure: 'gate',
        attr: 'fire',
        hp: [1150, 2450, 3600],
        hits: [
          [6, 3],
          [13, 3],
          [21, 3],
        ],
        obstacles: { hard: { warnings: [{ id: 'seal', turnsUntilApply: 2, hazard: farLock }] } },
      },
    ],
  },
  {
    id: 'resonance',
    title: '돌의 공명',
    reward: recruit,
    briefing: {
      easy: '드롭을 두 묶음으로 나눠 콤보를 이어 보세요.',
      normal: '2콤보 이상으로 공격하세요. 두 턴 뒤에는 흡수가 끝납니다.',
      hard: '3콤보 이상으로 공격하거나 두 턴을 넘기세요. 흡수 무효도 쓸 수 있습니다.',
    },
    enemies: [
      {
        name: '공명 파수기',
        figure: 'keystone',
        attr: 'dark',
        hp: [1900, 4100, 5900],
        hits: [
          [8, 3],
          [14, 2],
          [18, 2],
        ],
        gimmicks: {
          normal: [{ kind: 'COMBO_ABSORB', threshold: 1, remainingTurns: 2 }],
          hard: [{ kind: 'COMBO_ABSORB', threshold: 2, remainingTurns: 2 }],
        },
      },
    ],
  },
  {
    id: 'spindle',
    title: '돌림 기계',
    badge: 'elite',
    reward: bonus,
    briefing: {
      easy: '다음은 구역 보스입니다. 회복과 공격 스킬을 준비하세요.',
      normal: '전선을 건널 때 Space를 눌러 부유하세요.',
      hard: '전선을 피하거나 Space로 부유하세요. 다음 층에 쓸 스킬도 남겨 두세요.',
    },
    enemies: [
      {
        name: '돌림 기계',
        figure: 'pendulum',
        attr: 'water',
        hp: [2100, 5050, 7550],
        hits: [
          [9, 3],
          [16, 2],
          [22, 2],
        ],
        obstacles: {
          normal: { initial: [{ kind: 'wire', edges: [wire], remainingTurns: 2 }] },
          hard: { initial: [{ kind: 'wire', edges: [wire, returnWire], remainingTurns: 3 }] },
        },
      },
    ],
  },
];

const checkpoint: Scene = {
  id: 'heart',
  title: '석조 중심체',
  badge: 'boss',
  reward: evolve,
  briefing: { hard: '근성에 주의하세요. 강타 전 회복·경감 또는 세로 회복 추가타로 마무리하세요.' },
  enemies: [
    {
      name: '석조 중심체',
      figure: 'pendulum',
      attr: 'wood',
      hp: [3550, 8900, 12500],
      hits: [
        [8, 1],
        [15, 1],
        [18, 1],
      ],
      cycle: [
        { chargeTurns: 3, heavyDamage: 24, openingTurns: 3, heavyLeavesOneHp: true },
        { chargeTurns: 2, heavyDamage: 42, openingTurns: 2, heavyLeavesOneHp: false },
        { chargeTurns: 2, heavyDamage: 108, openingTurns: 1, heavyLeavesOneHp: false },
      ],
      gimmicks: { hard: [{ kind: 'RESOLVE', minHpRatio: 0.5 }] },
    },
  ],
};

function materialize(
  scene: Scene,
  level: DifficultyId,
  zone: RunZone,
  floorNumber: number,
): FloorDef {
  const { id, title, enemies, badge, reward, briefing, restHeal } = scene;
  const first = projectActor(enemies[0], level, id + '-a');
  const encounter: EncounterDef = {
    victory: 'defeat_all',
    enemies: enemies[1] ? [first, projectActor(enemies[1], level, id + '-b')] : [first],
  };
  const hint = typeof briefing === 'string' ? briefing : briefing?.[level];
  return {
    id,
    title,
    zone,
    floorNumber,
    encounter,
    reward,
    ...(hint ? { briefing: hint } : {}),
    ...(badge ? { badge } : {}),
    ...(restHeal !== undefined ? { interFloorHealRatio: restHeal } : {}),
    // The legacy summaries still expose a preset key and total HP.
    enemyPresetId: first.preset.id,
    enemyMaxHp: encounter.enemies.reduce((sum, e) => sum + e.preset.maxHp, 0),
  };
}

/** The closing reward is part of the route. No synthetic 11F or extra victory turn. */
export function galleryCampaign(level: DifficultyId): RunConfig {
  const floors = lessons.map((scene, i) => materialize(scene, level, stoneGallery, i + 1));
  const last = materialize(checkpoint, level, stoneGallery, floors.length + 1);
  return {
    ...PROVISIONAL_RUN_CONFIG,
    floors: [...floors, { ...last, exit: 'checkpoint' }],
    bonusPool: [
      {
        id: 'restore',
        label: '응급 복구 +40%',
        description: '최대 HP의 40% 회복 (상한 초과 불가)',
        effect: { kind: 'HEAL_RATIO', ratio: 0.4 },
      },
      {
        id: 'temper',
        label: '전투 출력 +10%',
        description: '이번 런 동안 출전 파티 공격력 +10% 누적',
        effect: { kind: 'RUN_ATK_BOOST', rate: 0.1 },
      },
    ],
  };
}
