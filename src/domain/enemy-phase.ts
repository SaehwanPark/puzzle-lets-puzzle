import { applyHazardSpecs, decrementCellHazards, decrementOrbBlindTurns } from './hazards';
import type {
  DomainEvent,
  EnemyState,
  GameConfig,
  GameState,
  OwnedTelegraph,
  TransitionResult,
} from './types';

/** Resolve every surviving HP threshold once, in formation order, without changing focus. */
export function applyEnemyPhaseTransition(state: GameState, config: GameConfig) {
  const transitionedEnemyIds: string[] = [];
  const events: DomainEvent[] = [];
  const telegraphedHazards = [...state.telegraphedHazards];
  let { board, hazards, nextTelegraphSeq } = state;
  const group = state.encounter.enemies.length > 1;
  const enemies = state.encounter.enemies.map((enemy) => {
    const spec = enemy.phaseTransition;
    if (!spec || !shouldTriggerPhaseTransition(enemy).state) return enemy;

    // Keep the solo phase's original grace turn. In a formation, age existing O
    // exactly once before installing fresh phase effects, even if two actors shift.
    if (group && !transitionedEnemyIds.length) {
      board = decrementOrbBlindTurns(board);
      hazards = decrementCellHazards(hazards);
    }
    transitionedEnemyIds.push(enemy.id);
    if (spec.hazardSpecs) {
      ({ board, hazards } = applyHazardSpecs(board, hazards, spec.hazardSpecs, config));
      for (const hazard of spec.hazardSpecs) {
        events.push({ type: 'HAZARD_APPLIED', enemyId: enemy.id, hazard });
      }
    }
    for (const tg of spec.telegraphSpecs ?? []) {
      const telegraph: OwnedTelegraph = {
        ...tg,
        ownerId: enemy.id,
        id: `${group ? 'phase' : tg.id}-${nextTelegraphSeq++}`,
      };
      telegraphedHazards.push(telegraph);
      events.push({ type: 'HAZARD_TELEGRAPHED', enemyId: enemy.id, telegraph });
    }
    const attr = spec.attrChange ?? enemy.attr;
    const name = spec.nameChange ?? enemy.name;
    events.push({
      type: 'ENEMY_PHASE_CHANGED',
      enemyId: enemy.id,
      phaseId: spec.id,
      fromAttr: enemy.attr,
      toAttr: attr,
      name,
    });
    events.push({ type: 'ENEMY_SPEECH', tone: 'alert', textKey: 'phaseShift' });
    return {
      ...enemy,
      attr,
      name,
      gimmicks: spec.gimmicksReplace?.map((g) => ({ ...g })) ?? enemy.gimmicks,
      hazardScript: spec.hazardScriptReplace?.map((s) => ({ ...s })) ?? enemy.hazardScript,
      hazardScriptCursor: spec.hazardScriptReplace ? 0 : enemy.hazardScriptCursor,
      ...(spec.voidAfterTurn ? { pendingVoid: spec.voidAfterTurn } : {}),
      ...(spec.releaseGuard && enemy.allyGuard ? { allyGuard: null } : {}),
      phaseTransitionTriggered: true,
    };
  });
  const transitioned = transitionedEnemyIds.length > 0;
  return {
    state: transitioned
      ? {
          ...state,
          board,
          hazards,
          telegraphedHazards,
          nextTelegraphSeq,
          encounter: { ...state.encounter, enemies },
        }
      : state,
    events,
    transitioned,
    transitionedEnemyIds,
  };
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
