import { findMatches, refillClearedCells } from './matching';
import type {
  DomainEvent,
  GameConfig,
  GameState,
  MatchCluster,
  SkillState,
  TransitionResult,
} from './types';

export function calculateCleanFinishBonusRatio(remainingMs: number, config: GameConfig): number {
  if (remainingMs <= 0 || config.cleanFinishStepMs <= 0) return 0;
  const steps = Math.floor(remainingMs / config.cleanFinishStepMs);
  const rawRatio = steps * config.cleanFinishBonusPerStep;
  return Math.min(config.cleanFinishMaxBonusRatio, Math.round(rawRatio * 1000) / 1000);
}

export function calculateComboDamage(
  cluster: MatchCluster,
  comboIndex: number,
  bonusMultiplier: number,
  config: GameConfig,
): number {
  if (cluster.color === 'heal') return 0;
  const extraOrbs = Math.max(0, cluster.cells.length - 3);
  const orbFactor = 1 + extraOrbs * config.orbBonusPerExtra;
  const comboFactor = 1 + (comboIndex - 1) * config.comboScalingPerCombo;
  return Math.round(config.baseComboDamage * orbFactor * comboFactor * bonusMultiplier);
}

export function calculateTotalHeal(clusters: readonly MatchCluster[], config: GameConfig): number {
  let totalOrbs = 0;
  for (const cluster of clusters) {
    if (cluster.color === 'heal') {
      totalOrbs += cluster.cells.length;
    }
  }
  return totalOrbs * config.healPerOrb;
}

function decrementSkillCooldowns(skills: readonly SkillState[]): readonly SkillState[] {
  return skills.map((s) => ({
    ...s,
    remainingCooldown: Math.max(0, s.remainingCooldown - 1),
  }));
}

export function beginResolving(
  state: GameState,
  config: GameConfig,
  cleanFinish: boolean,
  remainingMsAtEnd: number,
  preEvents: readonly DomainEvent[] = [],
): TransitionResult<GameState> {
  const clusters = findMatches(state.board);
  const bonusRatio = cleanFinish ? calculateCleanFinishBonusRatio(remainingMsAtEnd, config) : 0;
  const bonusMultiplier = (1 + bonusRatio) * state.turnDamageMultiplier;

  const totalDamage = clusters.reduce(
    (sum, cluster, idx) => sum + calculateComboDamage(cluster, idx + 1, bonusMultiplier, config),
    0,
  );
  const totalHeal = calculateTotalHeal(clusters, config);

  const events: DomainEvent[] = [
    ...preEvents,
    {
      type: 'TURN_ENDED',
      cleanFinish,
      remainingMs: Math.max(0, remainingMsAtEnd),
      bonusRatio,
      totalPlannedCombos: clusters.length,
    },
  ];

  const nextState: GameState = {
    ...state,
    lastCleanFinishBonusRatio: bonusRatio,
    phase: {
      kind: 'RESOLVING',
      clusters,
      revealedCount: 0,
      stepTimerMs: clusters.length > 0 ? 0 : Math.round(config.resolveStepMs * 0.4),
      cleanFinish,
      remainingMsAtEnd: Math.max(0, remainingMsAtEnd),
      totalDamage,
      totalHeal,
      bonusMultiplier,
    },
  };

  return { state: nextState, events };
}

export function tickResolving(
  state: GameState,
  config: GameConfig,
  dtMs: number,
): TransitionResult<GameState> {
  if (state.phase.kind !== 'RESOLVING') {
    return { state, events: [] };
  }

  const phase = state.phase;
  const events: DomainEvent[] = [];
  let timer = phase.stepTimerMs - dtMs;

  if (timer > 0) {
    return {
      state: { ...state, phase: { ...phase, stepTimerMs: timer } },
      events,
    };
  }

  if (phase.revealedCount < phase.clusters.length) {
    const cluster = phase.clusters[phase.revealedCount];
    const nextRevealed = phase.revealedCount + 1;
    if (cluster) {
      events.push({
        type: 'COMBO_RESOLVED',
        comboIndex: nextRevealed,
        cluster,
      });
    }
    timer = config.resolveStepMs;
    return {
      state: {
        ...state,
        phase: {
          ...phase,
          revealedCount: nextRevealed,
          stepTimerMs: timer,
        },
      },
      events,
    };
  }

  // All combos revealed: apply damage, heal, refill board, check victory / enemy turn.
  const comboCount = phase.clusters.length;
  const remainingEnemyHp = Math.max(0, state.enemy.hp - phase.totalDamage);
  const healedPlayerHp = Math.min(state.player.maxHp, state.player.hp + phase.totalHeal);

  if (phase.totalDamage > 0) {
    events.push({
      type: 'ENEMY_DAMAGED',
      amount: phase.totalDamage,
      totalCombos: comboCount,
      remainingHp: remainingEnemyHp,
    });
  }
  if (phase.totalHeal > 0) {
    events.push({
      type: 'PLAYER_HEALED',
      amount: phase.totalHeal,
      hp: healedPlayerHp,
    });
  }

  const gravityPolicy = config.skyfall ? 'allow' : config.skyfallOffGravityMatchPolicy;
  const refilled = refillClearedCells(
    state.board,
    phase.clusters,
    state.rngState,
    state.nextOrbSeq,
    gravityPolicy,
  );

  const baseUpdated: GameState = {
    ...state,
    rngState: refilled.rngState,
    nextOrbSeq: refilled.nextOrbSeq,
    board: refilled.board,
    turnDamageMultiplier: 1,
    enemy: { ...state.enemy, hp: remainingEnemyHp },
    player: { ...state.player, hp: healedPlayerHp },
    lastComboCount: comboCount,
    lastDamageDealt: phase.totalDamage,
  };

  if (remainingEnemyHp <= 0) {
    events.push(
      { type: 'ENEMY_SPEECH', tone: 'hurt', textKey: 'victory', comboCount },
      { type: 'BATTLE_WON' },
    );
    return {
      state: { ...baseUpdated, phase: { kind: 'VICTORY' } },
      events,
    };
  }

  const decrementedCounter = state.enemy.turnCounter - 1;
  const shouldAttack = decrementedCounter <= 0;
  const nextCounter = shouldAttack ? state.enemy.attackIntervalTurns : decrementedCounter;
  const damageDealt = shouldAttack ? state.enemy.attackDamage : 0;

  if (comboCount >= 4) {
    events.push({
      type: 'ENEMY_SPEECH',
      tone: 'hurt',
      textKey: 'bigCombo',
      comboCount,
      amount: phase.totalDamage,
    });
  } else if (comboCount >= 1) {
    events.push({
      type: 'ENEMY_SPEECH',
      tone: 'hurt',
      textKey: 'hit',
      comboCount,
      amount: phase.totalDamage,
    });
  } else {
    events.push({ type: 'ENEMY_SPEECH', tone: 'normal', textKey: 'miss' });
  }

  return {
    state: {
      ...baseUpdated,
      enemy: {
        ...baseUpdated.enemy,
        turnCounter: nextCounter,
      },
      phase: {
        kind: 'ENEMY_ACTING',
        timerMs: config.enemyActionDurationMs,
        didAttack: shouldAttack,
        damageDealt,
      },
    },
    events,
  };
}

export function tickEnemyActing(
  state: GameState,
  _config: GameConfig,
  dtMs: number,
): TransitionResult<GameState> {
  if (state.phase.kind !== 'ENEMY_ACTING') {
    return { state, events: [] };
  }

  const remaining = state.phase.timerMs - dtMs;
  if (remaining > 0) {
    return {
      state: { ...state, phase: { ...state.phase, timerMs: remaining } },
      events: [],
    };
  }

  const events: DomainEvent[] = [];
  let nextPlayerHp = state.player.hp;

  if (state.phase.didAttack) {
    nextPlayerHp = Math.max(0, state.player.hp - state.phase.damageDealt);
    events.push(
      {
        type: 'ENEMY_ATTACKED',
        damage: state.phase.damageDealt,
        playerHp: nextPlayerHp,
      },
      {
        type: 'ENEMY_SPEECH',
        tone: 'alert',
        textKey: 'attack',
        amount: state.phase.damageDealt,
      },
    );
  } else if (state.enemy.turnCounter === 1) {
    events.push({
      type: 'ENEMY_SPEECH',
      tone: 'alert',
      textKey: 'telegraph',
    });
  }

  if (nextPlayerHp <= 0) {
    events.push({ type: 'BATTLE_LOST' });
    return {
      state: {
        ...state,
        player: { ...state.player, hp: 0 },
        phase: { kind: 'DEFEAT' },
      },
      events,
    };
  }

  const nextTurnNumber = state.turnNumber + 1;
  events.push({ type: 'TURN_STARTED', turnNumber: nextTurnNumber });

  return {
    state: {
      ...state,
      turnNumber: nextTurnNumber,
      player: { ...state.player, hp: nextPlayerHp },
      skills: decrementSkillCooldowns(state.skills),
      phase: { kind: 'IDLE' },
    },
    events,
  };
}
