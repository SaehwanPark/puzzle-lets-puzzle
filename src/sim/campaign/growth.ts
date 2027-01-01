import { version } from '../../../package.json';
import { applyZoneBudget, bonus, evolve, recruit, zoneGrowth } from '../../config/campaign';
import { reduceRun } from '../../domain/run/run-reducer';
import { resolveFloorVictory } from '../../domain/run/run-rewards';
import type { FloorDef, RunConfig, RunState } from '../../domain/run/run-types';
import type { GameState } from '../../domain/types';
import { beginEngineAudit, game, playFloor } from './campaign';
import { reward } from './choices';
import { halfTemper } from './pressure';

// docs/09 §5, 21–100. G = the single R offering growth. Lowercase = D/S or R/S.
// Preserve the original P7a reward-only model, including its hypothetical third zone.
const sequence = [
  'DRDRGdRDRE',
  'rRRGSRRRSE',
  'RRRRGSRRRE',
  ...Array<string>(4).fill('SRRRGSRRRE'),
  'SRRRGSRRS-',
];

const awards: Record<string, FloorDef['reward']> = {
  D: recruit,
  R: bonus,
  G: zoneGrowth,
  S: bonus,
  E: evolve,
  '-': { kind: 'none' },
};

function modelFloors(budget: boolean): FloorDef[] {
  return sequence.flatMap((row, i) =>
    [...row].map((code, j) => {
      const number = 21 + 10 * i + j;
      // Standalone S on both controls is just the 50% recovery.
      const reward = awards[code === 'S' && !budget ? '-' : code.toUpperCase()];
      if (!reward) throw new Error('Unknown reward code ' + code);
      return {
        id: 'reward-only-' + number,
        floorNumber: number,
        title: '보상 모형',
        zone: { index: i + 3, name: '모형', theme: 'spire', backdrop: 'procedural' },
        enemyPresetId: 'no-combat',
        enemyMaxHp: 0,
        ...(['d', 'r', 'S'].includes(code) ? { interFloorHealRatio: 0.5 } : {}),
        reward,
      } satisfies FloorDef;
    }),
  );
}

type Policy = 'repeat' | 'half' | 'recover' | 'service' | 'skip25';

function project(initial: RunState, frame: GameState, route: RunConfig, policy: Policy) {
  const run = policy === 'half' ? halfTemper(route) : route;
  let state = initial;
  const rows = [];
  for (const floor of run.floors.slice(20)) {
    if (state.phase !== 'SCOUT' || state.floorIndex !== floor.floorNumber - 1)
      throw new Error('Missing model step');
    // Fixed HP/CD at settlement, NOT a forecast of health, skill casts or survival.
    const result = resolveFloorVictory(state, frame, state.leaderSlotIndex, run, []);
    const offer = result.state;
    const kind =
      policy === 'skip25' && floor.floorNumber === 25
        ? 'HEAL_RATIO'
        : policy === 'service' &&
            offer.pendingBonusOptions.some((o) => o.effect.kind === 'SERVICE_ACTIVE')
          ? 'SERVICE_ACTIVE'
          : 'RUN_ATK_BOOST';
    const pick =
      offer.phase === 'SCOUT' || offer.phase === 'RUN_VICTORY'
        ? null
        : reward(offer, run, 'TACTICAL', kind);
    state = pick ? reduceRun(offer, pick, run, game).state : offer;
    if (pick && state.phase === offer.phase) throw new Error('Rejected model reward');
    rows.push({
      floor: floor.floorNumber,
      candidates: offer.pendingDraftUnitIds.length,
      roster: state.roster.length,
      evolved: Object.keys(state.evolvedUnits).length,
      bonuses: offer.pendingBonusOptions.map((o) => o.id),
      chosen: pick?.type === 'PICK_RUN_BONUS' ? pick.bonusId : pick?.type,
      hp: state.playerHp,
      cd: state.activeUnitIds.map((id) => state.unitCooldowns[id]),
      attack: Math.round(state.runModifiers.atkBonusRate * 100),
    });
  }
  if (state.phase !== 'RUN_VICTORY') throw new Error('Unsettled reward sequence');
  return { policy, rows };
}

export function growthAudit() {
  const { run, state: start } = beginEngineAudit('hard', 4242);
  if (run.floors.length !== 20) throw new Error('P7a requires the 20F reference route');
  // Append only settlement data so that 20F pays its ordinary inter-floor heal.
  const prefix = run.floors.map(({ exit, ...floor }) => {
    if (Boolean(exit) !== (floor.floorNumber === 20)) throw new Error('Unexpected checkpoint');
    return floor;
  });
  const control = { ...run, floors: [...prefix, ...modelFloors(false)] };
  const route = { ...run, floors: applyZoneBudget([...prefix, ...modelFloors(true)]) };
  let state = start;
  let frame = null;
  for (const floor of prefix) {
    const { next, settled } = playFloor(state, route, 'TACTICAL');
    if (next.phase !== 'SCOUT') throw new Error('P7a lost its reference at ' + floor.floorNumber);
    state = next;
    frame = settled.battle;
  }
  if (frame?.phase.kind !== 'VICTORY') throw new Error('Missing 20F settlement');
  const policies: Policy[] = ['repeat', 'half', 'recover', 'service', 'skip25'];
  return {
    version,
    modelOnlyFrom: 21,
    seed: state.runSeed,
    fixedHp: frame.player.hp,
    fixedCd: frame.skills.map((s) => s.remainingCooldown),
    openingAttack: Math.round(state.runModifiers.atkBonusRate * 100),
    projections: policies.map((p) =>
      project(state, frame, p === 'repeat' || p === 'half' ? control : route, p),
    ),
  };
}

export function formatGrowth(audit: ReturnType<typeof growthAudit>) {
  return [
    'v' +
      audit.version +
      ' · 1–20F hard TACTICAL ' +
      audit.seed +
      ' · 21–100F 보상 모형 (전투 없음)',
    '고정 정산 HP ' +
      audit.fixedHp +
      ' · CD ' +
      audit.fixedCd.join('/') +
      ' · 시작 강화 +' +
      audit.openingAttack +
      '%',
    '정책 | 공격 선택 수 | 30~100층 구역 말 누적 공격 보너스(%) | 유닛/진화 | 회복/정비 선택 수',
    ...audit.projections.map(({ policy, rows }) => {
      const count = (id: string) => rows.filter((r) => r.chosen === id).length;
      const last = rows.at(-1);
      return [
        policy,
        count('temper'),
        rows
          .filter((r) => r.floor % 10 === 0)
          .map((r) => r.attack)
          .join(' '),
        last?.roster + '/' + last?.evolved,
        count('recover') + count('restore') + '/' + count('service'),
      ].join(' | ');
    }),
  ].join('\n');
}
