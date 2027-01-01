import { version } from '../../../package.json';
import type { DifficultyId } from '../../config/session-options';
import type { RunBonusEffect, RunConfig, RunState } from '../../domain/run/run-types';
import { AUDIT_SEEDS } from '../run/run-audit';
import { beginEngineAudit, playFloor, type AdjustDrag } from './campaign';
import type { Profile } from './moves';

type Floor = ReturnType<typeof playFloor>['record'];

// Only for controlled comparisons. The caller chooses the first altered reward.
export function halfTemper(run: RunConfig): RunConfig {
  return {
    ...run,
    bonusPool: run.bonusPool.map((bonus) =>
      bonus.effect.kind === 'RUN_ATK_BOOST'
        ? { ...bonus, effect: { ...bonus.effect, rate: 0.05 } }
        : bonus,
    ),
  };
}

// Replay the old final strike on the same engine as the candidate.
function reference(run: RunConfig, difficulty: DifficultyId): RunConfig {
  if (difficulty === 'easy') return run;
  const heavyDamage = difficulty === 'hard' ? 96 : 38;
  const last = run.floors.at(-1);
  const encounter = last?.encounter;
  if (last?.floorNumber !== 20 || !encounter || encounter.enemies.length !== 2) {
    throw new Error('P6c2b requires the 20F twin boss route');
  }
  const [relay, boss] = encounter.enemies;
  const cycle = boss.preset.attackCycle;
  if (!cycle) throw new Error('Missing charge');
  const preset = { ...boss.preset, attackCycle: { ...cycle, heavyDamage } };
  return {
    ...run,
    floors: [
      ...run.floors.slice(0, -1),
      { ...last, encounter: { ...encounter, enemies: [relay, { ...boss, preset }] } },
    ],
  };
}

// These samples use neither time scaling nor timer extensions. A pause while
// holding still before the first step would not consume the movement clock.
function hesitate(early: boolean): AdjustDrag {
  return (_, inputs) => {
    const elapsed = inputs.reduce((t, i) => t + (i.type === 'TICK' ? i.dtMs : 0), 0);
    const split = early ? inputs.findIndex((i) => i.type === 'TICK') + 1 : inputs.length - 1;
    if (!split || elapsed >= 13500) throw new Error('Expected a short drag');
    return [
      ...inputs.slice(0, split),
      { type: 'TICK', dtMs: 13500 - elapsed },
      ...inputs.slice(split),
    ];
  };
}

const addShield: AdjustDrag = (battle, inputs) =>
  battle.turnNumber === 3 && battle.skills[3]?.remainingCooldown === 0
    ? [{ type: 'TRIGGER_SKILL_SLOT', slotIndex: 3 }, ...inputs]
    : inputs;

function follow(
  initial: RunState,
  run: RunConfig,
  profile: Profile,
  bonus: RunBonusEffect['kind'],
) {
  let state = initial;
  const floors = [];
  while (state.phase === 'SCOUT') {
    const { record, next } = playFloor(state, run, profile, { bonus });
    floors.push(record);
    state = next;
  }
  return floors;
}

function slowFloor(state: RunState, run: RunConfig, profile: Profile) {
  return {
    late: playFloor(state, run, profile, { adjust: hesitate(false) }).record,
    early: playFloor(state, run, profile, { adjust: hesitate(true) }).record,
  };
}

function timingFloors(difficulty: DifficultyId, seed: number, profile: Profile, leader: number) {
  if (leader !== 0) return [];
  if (difficulty === 'easy' && seed === 4242 && profile === 'ENTRY') return [1, 5];
  if (difficulty === 'normal' && seed === 4242 && profile === 'ENTRY') return [15, 20];
  if (difficulty === 'hard' && seed === 2027 && profile === 'PUZZLE') return [17, 20];
  return [];
}

function sample(
  difficulty: DifficultyId,
  seed: number,
  profile: Profile,
  leader = 0,
  holdout = false,
) {
  const { run: live, state: initial } = beginEngineAudit(difficulty, seed, leader);
  const run = reference(live, difficulty);
  const baseline = [];
  const timing = [];
  const timed = timingFloors(difficulty, seed, profile, leader);
  let shield: Floor | undefined;
  let reduced: Floor[] | undefined;
  let heavy: Floor | undefined;
  let state = initial;
  while (state.phase === 'SCOUT') {
    const floor = state.floorIndex + 1;
    const { record, next } = playFloor(state, run, profile);
    baseline.push(record);
    if (!holdout && difficulty !== 'easy' && floor === 11) {
      reduced = follow(state, halfTemper(run), profile, 'RUN_ATK_BOOST');
    }
    if (difficulty !== 'easy' && floor === 20) heavy = playFloor(state, live, profile).record;
    if (
      difficulty === 'hard' &&
      profile === 'ENTRY' &&
      floor === 10 &&
      record.turns[2]?.cd[3] === 0
    ) {
      shield = playFloor(state, run, profile, { adjust: addShield }).record;
    }
    if (timed.includes(floor)) {
      timing.push({
        floor,
        ...slowFloor(state, run, profile),
        ...(floor === 20 ? { heavy: slowFloor(state, live, profile) } : {}),
      });
    }
    state = next;
  }
  return { difficulty, seed, profile, leader, baseline, shield, reduced, heavy, timing };
}

export function pressureAudit() {
  const runs = [sample('easy', 4242, 'ENTRY')];
  const restore = [];
  for (const difficulty of ['normal', 'hard'] as const) {
    for (const seed of AUDIT_SEEDS) {
      for (const leader of [0, 2, 3]) runs.push(sample(difficulty, seed, 'ENTRY', leader));
      for (const profile of ['PUZZLE', 'TACTICAL'] as const)
        runs.push(sample(difficulty, seed, profile));
    }
    const { state, run } = beginEngineAudit(difficulty, 2027);
    restore.push({ difficulty, seed: 2027, floors: follow(state, run, 'TACTICAL', 'HEAL_RATIO') });
  }
  const holdout = [73, 9001].flatMap((seed) => [
    sample('normal', seed, 'ENTRY', 0, true),
    sample('hard', seed, 'PUZZLE', 0, true),
    sample('hard', seed, 'TACTICAL', 0, true),
  ]);
  return { version, runs, restore, holdout };
}

export function formatPressure(audit: ReturnType<typeof pressureAudit>) {
  function report(floors: Floor[]) {
    const last = floors.at(-1);
    if (!last) return '—';
    const turns = floors.flatMap((f) => f.turns);
    const lost = turns.reduce((total, t) => total + t.lost, 0);
    const stalled = turns.filter((t) => (t.voided || t.absorbed) && t.damage <= 0);
    return [
      last.floor + 'F ' + last.outcome,
      turns.length,
      lost,
      Math.min(...turns.map((t) => t.hpAfter)),
      stalled.length,
    ].join('/');
  }
  function row(r: ReturnType<typeof sample>) {
    const base = r.baseline.slice(10);
    const live = r.heavy ? [...base.slice(0, -1), r.heavy] : base;
    return [
      [r.difficulty, r.seed, r.profile, r.leader].join(' '),
      report(base),
      report(r.reduced ?? []),
      report(live),
    ].join(' | ');
  }
  const entered = audit.runs.filter(
    (r) => r.difficulty === 'hard' && r.profile === 'ENTRY' && r.baseline[9],
  );
  const dead = entered.filter((r) => r.baseline[9]?.outcome === 'DEFEAT');
  const ready = dead.flatMap((r) => (r.shield ? [r.shield] : []));
  return [
    `어려움 입문 10층 패배 ${dead.length}/${entered.length} · 이 중 R 추가 가능 ${ready.length} · 추가 후 격파 ${ready.filter((f) => f.outcome === 'CLEAR').length}`,
    `v${audit.version} · 11~20층 · 마지막 층과 결과/턴/HP 손실/최저 HP/무효·흡수 순피해 0 이하 턴`,
    '난이도 시드 정책 리더 슬롯 | 이전 강타 | A 후반 공격 강화 절반 | B 현재 강타',
    ...audit.runs.filter((r) => r.baseline.length > 10).map(row),
    '추가 시드',
    ...audit.holdout.map(row),
    '공격 강화 없이 회복만 선택한 공략 정책',
    ...audit.restore.map((r) => [r.difficulty, r.seed, report(r.floors.slice(10))].join(' ')),
    '10층 R 분기와 숙고 시간, 미도달·시드별 세부 입력은 --json에서 확인하세요.',
  ].join('\n');
}
