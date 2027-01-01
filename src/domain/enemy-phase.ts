import { focusEnemy, updateTarget } from './encounter';
import { applyHazardSpecs } from './hazards';
import type {
  DomainEvent,
  EnemyState,
  GameConfig,
  GameState,
  TelegraphedBoardHazard,
  TransitionResult,
} from './types';

/**
 * Pure, deterministic HP-threshold enemy phase transition.
 * Never deals damage, never triggers lethal hazards, and fires at most once per enemy.
 */
export function applyEnemyPhaseTransition(
  state: GameState,
  config: GameConfig,
): {
  readonly state: GameState;
  readonly events: readonly DomainEvent[];
  readonly transitioned: boolean;
} {
  const enemy = focusEnemy(state);
  const spec = enemy.phaseTransition;
  if (!spec || enemy.phaseTransitionTriggered || enemy.hp <= 0) {
    return { state, events: [], transitioned: false };
  }

  const thresholdHp = Math.floor(enemy.maxHp * spec.hpRatioThreshold);
  if (enemy.hp > thresholdHp) {
    return { state, events: [], transitioned: false };
  }

  const fromAttr = enemy.attr;
  const toAttr = spec.attrChange ?? enemy.attr;
  const nextName = spec.nameChange ?? enemy.name;
  const nextGimmicks =
    spec.gimmicksReplace !== undefined
      ? spec.gimmicksReplace.map((g) => ({ ...g }))
      : enemy.gimmicks;
  const nextHazardScript =
    spec.hazardScriptReplace !== undefined
      ? spec.hazardScriptReplace.map((s) => ({ ...s }))
      : enemy.hazardScript;

  let nextBoard = state.board;
  let nextHazards = state.hazards;
  const events: DomainEvent[] = [];

  if (spec.hazardSpecs && spec.hazardSpecs.length > 0) {
    // Only apply board hazards explicitly configured on the phase transition spec.
    const applied = applyHazardSpecs(nextBoard, nextHazards, spec.hazardSpecs, config);
    nextBoard = applied.board;
    nextHazards = applied.hazards;
    for (const h of spec.hazardSpecs) {
      events.push({ type: 'HAZARD_APPLIED', hazard: h });
    }
  }

  let nextTelegraphs: readonly TelegraphedBoardHazard[] = state.telegraphedHazards;
  let nextTelegraphSeq = state.nextTelegraphSeq;
  if (spec.telegraphSpecs && spec.telegraphSpecs.length > 0) {
    const added: TelegraphedBoardHazard[] = [];
    for (const tg of spec.telegraphSpecs) {
      const created: TelegraphedBoardHazard = {
        ...tg,
        id: `${tg.id}-${nextTelegraphSeq}`,
      };
      nextTelegraphSeq += 1;
      added.push(created);
      events.push({ type: 'HAZARD_TELEGRAPHED', telegraph: created });
    }
    nextTelegraphs = [...state.telegraphedHazards, ...added];
  }

  events.push({
    type: 'ENEMY_PHASE_CHANGED',
    phaseId: spec.id,
    fromAttr,
    toAttr,
    name: nextName,
  });
  events.push({
    type: 'ENEMY_SPEECH',
    tone: 'alert',
    textKey: 'phaseShift',
  });

  const nextState: GameState = {
    ...state,
    board: nextBoard,
    hazards: nextHazards,
    telegraphedHazards: nextTelegraphs,
    nextTelegraphSeq,
    encounter: updateTarget(state, {
      attr: toAttr,
      name: nextName,
      gimmicks: nextGimmicks,
      hazardScript: nextHazardScript,
      hazardScriptCursor: spec.hazardScriptReplace !== undefined ? 0 : enemy.hazardScriptCursor,
      phaseTransitionTriggered: true,
    }),
  };

  return { state: nextState, events, transitioned: true };
}

export function shouldTriggerPhaseTransition(
  enemy: Pick<EnemyState, 'hp' | 'maxHp' | 'phaseTransition' | 'phaseTransitionTriggered'>,
): TransitionResult<boolean> {
  const spec = enemy.phaseTransition;
  if (!spec || enemy.phaseTransitionTriggered || enemy.hp <= 0) {
    return { state: false, events: [] };
  }
  return {
    state: enemy.hp <= Math.floor(enemy.maxHp * spec.hpRatioThreshold),
    events: [],
  };
}
