import type { FloorDef, RunConfig, RunZone } from '../domain/run/run-types';
import type {
  AttackCycle,
  Attribute,
  EncounterDef,
  EnemyFigure,
  EnemySpawn,
  EnemyGimmick,
  EnemyPhaseTransition,
  HazardSpec,
  TelegraphedBoardHazard,
} from '../domain/types';
import type { DifficultyId } from './session-options';
import { PROVISIONAL_RUN_CONFIG } from './floors';

export const recruit = { kind: 'draft_3', fallback: 'bonus_choice' } as const;
export const bonus = { kind: 'bonus_choice' } as const;
export const evolve = { kind: 'evolve_choice' } as const;
export const zoneGrowth = { kind: 'bonus_choice', zoneGrowth: true } as const;

const serviceOffer: NonNullable<FloorDef['serviceOffer']> = [
  {
    id: 'recover',
    label: '체력 회복 +25%',
    description: '최대 HP의 25%를 회복합니다.',
    effect: { kind: 'HEAL_RATIO', ratio: 0.25 },
  },
  {
    id: 'service',
    label: '출전 스킬 정비',
    description: '대기 2턴 이상인 출전 스킬을 1턴씩 줄입니다. 최소 1턴은 남습니다.',
    effect: { kind: 'SERVICE_ACTIVE' },
  },
];

/** One authored investment per later zone. Skipped growth cannot be banked.
 * Ordinary service spends the usual 25% recovery instead of stacking on it.
 * Recruiting/evolving still pays its normal recovery, even if the pool runs out.
 */
export function applyZoneBudget(floors: readonly FloorDef[]): readonly FloorDef[] {
  const investments = new Set<number>();
  return floors.map((floor) => {
    const index = floor.zone?.index;
    if (index === undefined || index < 3 || floor.reward.kind === 'none') return floor;
    if (floor.reward.kind === 'bonus_choice' && floor.reward.zoneGrowth) {
      if (investments.has(index)) throw new Error('Duplicate investment in zone ' + index);
      investments.add(index);
      return floor;
    }
    const reward = floor.reward.kind === 'draft_3' ? recruit : floor.reward;
    return { ...floor, reward, serviceOffer };
  });
}

type Scale<T> = readonly [easy: T, normal: T, hard: T];
// A light strike, a visible countdown, then a finite opening. Damage is per actor.
export function pulse(damage: Scale<number>): Scale<AttackCycle> {
  return [
    { chargeTurns: 3, heavyDamage: damage[0], openingTurns: 3, heavyLeavesOneHp: true },
    { chargeTurns: 2, heavyDamage: damage[1], openingTurns: 2, heavyLeavesOneHp: false },
    { chargeTurns: 2, heavyDamage: damage[2], openingTurns: 1, heavyLeavesOneHp: false },
  ];
}

type Pressure = readonly [damage: number, interval: number];
type Obstruction = {
  readonly initial?: readonly HazardSpec[];
  readonly warnings?: readonly TelegraphedBoardHazard[];
};
type Slot = 'a' | 'b' | 'c';
export interface Actor {
  readonly guard?: {
    readonly to: Slot;
    readonly bonus: Scale<number>;
    readonly turns: Scale<number>;
  };
  readonly figure: EnemyFigure;
  readonly name: string;
  readonly attr: Attribute;
  readonly hp: Scale<number>;
  readonly defense?: Scale<number>;
  readonly hits: Scale<Pressure>;
  readonly cycle?: Scale<AttackCycle>;
  readonly shift?: Partial<Record<DifficultyId, EnemyPhaseTransition>>;
  readonly gimmicks?: Partial<Record<DifficultyId, readonly EnemyGimmick[]>>;
  readonly obstacles?: Partial<Record<DifficultyId, Obstruction>>;
}
export interface Scene {
  readonly id: string;
  readonly title: string;
  readonly badge?: NonNullable<FloorDef['badge']>;
  readonly briefing?: string | Partial<Record<DifficultyId, string>>;
  readonly reward: FloorDef['reward'];
  readonly restHeal?: number;
  readonly enemies: readonly [Actor] | readonly [Actor, Actor] | readonly [Actor, Actor, Actor];
}

const rank: Record<DifficultyId, 0 | 1 | 2> = { easy: 0, normal: 1, hard: 2 };

// Reuse shapes across roles. Damage clocks, finite defenses and board interference
// are authored separately; no difficulty transform of the legacy presets runs here.
function projectActor(actor: Actor, level: DifficultyId, scene: string, slot: Slot): EnemySpawn {
  const id = scene + '-' + slot;
  const i = rank[level];
  const [attackDamage, attackIntervalTurns] = actor.hits[i];
  const cycle = actor.cycle?.[i];
  const phaseTransition = actor.shift?.[level];
  const obstacle = actor.obstacles?.[level];
  return {
    id,
    ...(actor.guard
      ? {
          allyGuard: {
            targetId: scene + '-' + actor.guard.to,
            defenseBonus: actor.guard.bonus[i],
            remainingTurns: actor.guard.turns[i],
          },
        }
      : {}),
    figure: actor.figure,
    preset: {
      id,
      label: actor.name,
      name: actor.name,
      attr: actor.attr,
      maxHp: actor.hp[i],
      defense: actor.defense?.[i] ?? 0,
      attackDamage,
      attackIntervalTurns,
      ...(cycle ? { attackCycle: cycle } : {}),
      ...(phaseTransition ? { phaseTransition } : {}),
      gimmicks: actor.gimmicks?.[level] ?? [],
      initialHazards: obstacle?.initial ?? [],
      initialTelegraphs: obstacle?.warnings ?? [],
    },
  };
}

function materialize(
  scene: Scene,
  level: DifficultyId,
  zone: RunZone,
  floorNumber: number,
): FloorDef {
  const { id, title, enemies, badge, reward, briefing, restHeal } = scene;
  const first = projectActor(enemies[0], level, id, 'a');
  const second = enemies[1] && projectActor(enemies[1], level, id, 'b');
  const third = enemies[2] && projectActor(enemies[2], level, id, 'c');
  const encounter: EncounterDef = {
    victory: 'defeat_all',
    enemies: second ? (third ? [first, second, third] : [first, second]) : [first],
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

export interface CampaignZone {
  readonly zone: RunZone;
  readonly scenes: readonly Scene[];
}

/** A zone boss still pays its own reward. Only the end of the selected route is terminal. */
export function assembleCampaign(
  level: DifficultyId,
  ...zones: readonly CampaignZone[]
): RunConfig {
  const floors: FloorDef[] = [];
  for (const { zone, scenes } of zones) {
    for (const scene of scenes) floors.push(materialize(scene, level, zone, floors.length + 1));
  }
  const last = floors.at(-1);
  if (!last) throw new Error('A campaign needs a closing floor.');
  floors[floors.length - 1] = { ...last, exit: 'checkpoint' };
  return {
    ...PROVISIONAL_RUN_CONFIG,
    floors: applyZoneBudget(floors),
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
