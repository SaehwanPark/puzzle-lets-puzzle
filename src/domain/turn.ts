import { applyEnemyPhaseTransition } from './enemy-phase';
import {
  advanceTelegraphedHazards,
  cleanseAllDarkOnBoard,
  clearAllLocksOnBoard,
  decrementCellHazards,
  decrementOrbBlindTurns,
  enqueueNextScriptedTelegraph,
} from './hazards';
import { combineShieldReduction, resolveActiveParty } from './leader';
import { refillClearedCells } from './matching';
import {
  activeShieldReduction,
  computeResolutionPlan,
  decrementDefensiveBuffs,
  decrementEnemyGimmickTurns,
  decrementOffensiveBuffs,
  hasHazardPause,
} from './resolution';
import type {
  ActiveBuff,
  DomainEvent,
  GameConfig,
  GameState,
  ResolutionPlan,
  SkillState,
  SpeechTone,
  TransitionResult,
} from './types';

function decrementSkillCooldowns(skills: readonly SkillState[]): readonly SkillState[] {
  return skills.map((s) => ({
    ...s,
    remainingCooldown: Math.max(0, s.remainingCooldown - 1),
  }));
}

/** Settle once per turn, after damage and before victory carries CD to the next floor.
 * Reserve two ticks here so the ordinary turn tick still leaves a full turn of downtime.
 */
export function chargeBrushSubs(
  state: Pick<GameState, 'skills' | 'partyPresetId'>,
  plan: ResolutionPlan,
  config: GameConfig,
): readonly SkillState[] {
  if (!plan.leaderEval.chargeBrushSubs || plan.totalNetDamage <= 0) return state.skills;
  const party = resolveActiveParty(config, state.partyPresetId);
  return state.skills.map((slot) => {
    if (slot.slotIndex === plan.leaderEval.leaderSlotIndex || slot.remainingCooldown <= 2) {
      return slot;
    }
    const sub = party.find((unit) => unit.slotIndex === slot.slotIndex);
    return sub?.skill.effect.kind === 'BRUSH_PAINT'
      ? { ...slot, remainingCooldown: slot.remainingCooldown - 1 }
      : slot;
  });
}

function chooseResolutionSpeech(
  plan: ResolutionPlan,
  enemyHpAfter: number,
  clearedLocksByL: boolean,
  cleansedDarkByCross: boolean,
): {
  readonly tone: SpeechTone;
  readonly textKey: string;
  readonly comboCount?: number;
  readonly amount?: number;
} {
  if (enemyHpAfter <= 0) {
    return { tone: 'hurt', textKey: 'victory', comboCount: plan.totalCombos };
  }
  if (plan.piercedVoidAny) {
    return {
      tone: 'hurt',
      textKey: 'voidPierced',
      comboCount: plan.totalCombos,
      amount: plan.totalNetDamage,
    };
  }
  if (plan.resolveTriggered && plan.followUpDamage === 0) {
    return { tone: 'alert', textKey: 'resolve', comboCount: plan.totalCombos };
  }
  if (clearedLocksByL) {
    return { tone: 'hurt', textKey: 'locksClearedByL', comboCount: plan.totalCombos };
  }
  if (cleansedDarkByCross) {
    return { tone: 'hurt', textKey: 'darkCleansedByCross', comboCount: plan.totalCombos };
  }
  if (plan.absorbedAny && plan.totalAbsorbed > 0) {
    return {
      tone: 'normal',
      textKey: 'absorbed',
      comboCount: plan.totalCombos,
      amount: plan.totalAbsorbed,
    };
  }
  if (plan.voidedAny && plan.totalNetDamage === 0) {
    return { tone: 'normal', textKey: 'voided', comboCount: plan.totalCombos };
  }
  if (plan.totalCombos >= 4) {
    return {
      tone: 'hurt',
      textKey: 'bigCombo',
      comboCount: plan.totalCombos,
      amount: plan.totalNetDamage,
    };
  }
  if (plan.totalCombos >= 1) {
    return {
      tone: 'hurt',
      textKey: 'hit',
      comboCount: plan.totalCombos,
      amount: plan.totalNetDamage,
    };
  }
  return { tone: 'normal', textKey: 'miss' };
}

export function beginResolving(
  state: GameState,
  config: GameConfig,
  cleanFinish: boolean,
  remainingMsAtEnd: number,
  preEvents: readonly DomainEvent[] = [],
): TransitionResult<GameState> {
  const plan = computeResolutionPlan(state, config, cleanFinish, remainingMsAtEnd);

  const events: DomainEvent[] = [
    ...preEvents,
    {
      type: 'LEADER_EVALUATED',
      evaluation: plan.leaderEval,
    },
    {
      type: 'TURN_ENDED',
      cleanFinish,
      remainingMs: Math.max(0, remainingMsAtEnd),
      bonusRatio: plan.bonusRatio,
      totalPlannedCombos: plan.totalCombos,
    },
  ];

  const nextState: GameState = {
    ...state,
    lastCleanFinishBonusRatio: plan.bonusRatio,
    lastLeaderEval: plan.leaderEval,
    phase: {
      kind: 'RESOLVING',
      plan,
      revealedCount: 0,
      stepTimerMs: plan.clusters.length > 0 ? 0 : Math.round(config.resolveStepMs * 0.4),
      cleanFinish,
      remainingMsAtEnd: Math.max(0, remainingMsAtEnd),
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
  const { plan } = phase;
  const events: DomainEvent[] = [];
  let timer = phase.stepTimerMs - dtMs;

  if (timer > 0) {
    return {
      state: { ...state, phase: { ...phase, stepTimerMs: timer } },
      events,
    };
  }

  if (phase.revealedCount < plan.clusters.length) {
    const cluster = plan.clusters[phase.revealedCount];
    const snapshot = plan.countupSteps[phase.revealedCount];
    const nextRevealed = phase.revealedCount + 1;
    if (cluster) {
      events.push({
        type: 'COMBO_RESOLVED',
        comboIndex: nextRevealed,
        cluster,
      });
    }
    if (snapshot) {
      events.push({
        type: 'UNIT_COUNTUP_STEP',
        snapshot,
      });
    }
    timer = config.resolveStepMs;
    const waveReveal = plan.skyfallWaveReveals?.find(
      (reveal) => reveal.lastClusterIndex === phase.revealedCount,
    );
    return {
      state: {
        ...state,
        board: waveReveal?.board ?? state.board,
        phase: {
          ...phase,
          revealedCount: nextRevealed,
          stepTimerMs: timer,
        },
      },
      events,
    };
  }

  // Final countup pop: accumulated numbers bounce once with the leader-skill flourish
  // before packets leave the party cards and damage lands on the enemy.
  if (plan.clusters.length > 0 && phase.finaleEmitted !== true) {
    const finalSnapshot = plan.countupSteps[plan.countupSteps.length - 1] ?? null;
    events.push({
      type: 'COUNTUP_FINALE',
      snapshot: finalSnapshot,
      leaderEval: plan.leaderEval,
    });
    const finaleMs = Math.max(
      120,
      config.resolveFinaleMs ?? Math.round(config.resolveStepMs * 1.1),
    );
    return {
      state: {
        ...state,
        phase: {
          ...phase,
          finaleEmitted: true,
          stepTimerMs: finaleMs,
        },
      },
      events,
    };
  }

  // All combos revealed: emit packet evaluations, apply heal/shield/damage, refill board.
  const healedPlayerHp = Math.min(state.player.maxHp, state.player.hp + plan.totalHeal);

  if (plan.totalHeal > 0) {
    events.push({
      type: 'PLAYER_HEALED',
      amount: plan.totalHeal,
      hp: healedPlayerHp,
    });
  }

  let nextBuffs: ActiveBuff[] = decrementOffensiveBuffs(state.activeBuffs);
  if (plan.lShapeShieldRate > 0) {
    nextBuffs = [
      ...nextBuffs,
      {
        kind: 'SHIELD',
        sourceSlot: -1,
        reductionRate: plan.lShapeShieldRate,
        remainingTurns: 1,
      },
    ];
    events.push({
      type: 'SHIELD_GAINED',
      reductionRate: plan.lShapeShieldRate,
      source: 'l_shape',
    });
  }

  plan.packets.forEach((packet, packetIndex) => {
    events.push({ type: 'ATTACK_PACKET_RESOLVED', packetIndex, packet });
  });

  if (plan.followUpDamage > 0) {
    events.push({
      type: 'FOLLOW_UP_RESOLVED',
      amount: plan.followUpDamage,
      remainingHp: plan.enemyHpAfter,
    });
  }

  if (plan.totalNetDamage > 0) {
    events.push({
      type: 'ENEMY_DAMAGED',
      amount: plan.totalNetDamage,
      totalCombos: plan.totalCombos,
      remainingHp: plan.enemyHpAfter,
    });
  }

  // [2b] Apply shape-based board cleanses before match clearing & gravity so survivors stay clean.
  // When skyfall cascades are on, the settled board was already precomputed in the plan.
  let boardBeforeClear = plan.skyfallFinalBoard ?? state.board;
  let clearedLocksByL = false;
  let cleansedDarkByCross = false;
  if (plan.lShapeCount > 0) {
    const unlocked = clearAllLocksOnBoard(boardBeforeClear);
    boardBeforeClear = unlocked.board;
    if (unlocked.clearedCount > 0) {
      clearedLocksByL = true;
      events.push({ type: 'LOCKS_CLEARED_BY_L', count: unlocked.clearedCount });
    }
  }
  if (plan.crossCount > 0) {
    const reducedTurns = plan.crossCount * config.crossDarkCleanseTurns;
    const cleansed = cleanseAllDarkOnBoard(boardBeforeClear, reducedTurns);
    boardBeforeClear = cleansed.board;
    if (cleansed.cleansedOrbCount > 0) {
      cleansedDarkByCross = true;
      events.push({
        type: 'DARK_CLEANSED_BY_CROSS',
        crossCount: plan.crossCount,
        reducedTurns,
        cleansedOrbCount: cleansed.cleansedOrbCount,
      });
    }
  }

  const precomputedSkyfall = plan.skyfallFinalBoard !== undefined;
  const gravityPolicy = config.skyfall ? 'allow' : config.skyfallOffGravityMatchPolicy;
  const refilled = precomputedSkyfall
    ? {
        board: boardBeforeClear,
        rngState: plan.skyfallRngState ?? state.rngState,
        nextOrbSeq: plan.skyfallNextOrbSeq ?? state.nextOrbSeq,
      }
    : refillClearedCells(
        boardBeforeClear,
        plan.clusters,
        state.rngState,
        state.nextOrbSeq,
        gravityPolicy,
        config.minHealOrbsAfterRefill,
      );

  const baseUpdated: GameState = {
    ...state,
    skills: chargeBrushSubs(state, plan, config),
    rngState: refilled.rngState,
    nextOrbSeq: refilled.nextOrbSeq,
    board: refilled.board,
    activeBuffs: nextBuffs,
    enemy: { ...state.enemy, hp: plan.enemyHpAfter },
    player: { ...state.player, hp: healedPlayerHp },
    lastComboCount: plan.totalCombos,
    lastDamageDealt: plan.totalNetDamage,
  };

  const speech = chooseResolutionSpeech(
    plan,
    plan.enemyHpAfter,
    clearedLocksByL,
    cleansedDarkByCross,
  );
  events.push({ type: 'ENEMY_SPEECH', ...speech });

  if (plan.enemyHpAfter <= 0) {
    events.push({ type: 'BATTLE_WON' });
    return {
      state: { ...baseUpdated, phase: { kind: 'VICTORY' } },
      events,
    };
  }

  const phaseResult = applyEnemyPhaseTransition(baseUpdated, config);
  const afterPhaseState = phaseResult.state;
  if (phaseResult.transitioned) {
    events.push(...phaseResult.events);
  }

  // ENEMY_DELAY freezes both enemy attack counter and board telegraph countdowns.
  const wasDelayed = afterPhaseState.enemy.delayTurns > 0;
  const nextDelayTurns = wasDelayed ? afterPhaseState.enemy.delayTurns - 1 : 0;
  const decrementedCounter = wasDelayed
    ? afterPhaseState.enemy.turnCounter
    : afterPhaseState.enemy.turnCounter - 1;
  const shouldAttack = !wasDelayed && decrementedCounter <= 0;
  const nextCounter = shouldAttack ? afterPhaseState.enemy.attackIntervalTurns : decrementedCounter;
  const rawEnemyDamage = shouldAttack ? afterPhaseState.enemy.attackDamage : 0;
  const buffShieldRate = shouldAttack
    ? activeShieldReduction(nextBuffs, config.maxShieldReduction)
    : 0;
  const shieldReductionRate = shouldAttack
    ? combineShieldReduction(
        buffShieldRate,
        plan.leaderEval.damageReductionRate,
        config.shieldStackMode,
        config.maxShieldReduction,
      )
    : 0;
  const damageDealt = shouldAttack
    ? Math.max(1, Math.round(rawEnemyDamage * (1 - shieldReductionRate)))
    : 0;

  return {
    state: {
      ...afterPhaseState,
      enemy: {
        ...afterPhaseState.enemy,
        turnCounter: nextCounter,
        delayTurns: nextDelayTurns,
      },
      phase: {
        kind: 'ENEMY_ACTING',
        timerMs: config.enemyActionDurationMs,
        didAttack: shouldAttack,
        wasDelayed,
        rawDamage: rawEnemyDamage,
        damageDealt,
        shieldReductionRate,
        phaseTransitionedThisTurn: phaseResult.transitioned,
      },
    },
    events,
  };
}

export function tickEnemyActing(
  state: GameState,
  config: GameConfig,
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
    events.push({
      type: 'ENEMY_ATTACKED',
      damage: state.phase.damageDealt,
      rawDamage: state.phase.rawDamage,
      shieldReductionRate: state.phase.shieldReductionRate,
      playerHp: nextPlayerHp,
    });
  }

  if (nextPlayerHp <= 0) {
    events.push({
      type: 'ENEMY_SPEECH',
      tone: 'alert',
      textKey: 'attack',
      amount: state.phase.damageDealt,
    });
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

  // Decrement existing active hazards BEFORE materializing newly arrived telegraphs
  // so fresh hazards last their full configured turn duration.
  // Preserve newly applied phase-transition gimmicks and hazards for the player's first Phase 2 turn.
  const skipPhaseTurnDecay = state.phase.phaseTransitionedThisTurn === true;
  const decayedBoard = skipPhaseTurnDecay ? state.board : decrementOrbBlindTurns(state.board);
  const decayedHazards = skipPhaseTurnDecay ? state.hazards : decrementCellHazards(state.hazards);

  const hazardPaused = hasHazardPause(state.activeBuffs);
  const freezeTelegraphs = state.phase.wasDelayed || hazardPaused || skipPhaseTurnDecay;

  let nextBoard = decayedBoard;
  let nextHazards = decayedHazards;
  let nextTelegraphs = state.telegraphedHazards;
  let nextTelegraphSeq = state.nextTelegraphSeq;
  let nextEnemy = state.enemy;
  let enqueuedTelegraph = false;

  if (!freezeTelegraphs) {
    const advanced = advanceTelegraphedHazards(
      decayedBoard,
      decayedHazards,
      state.telegraphedHazards,
      config,
    );
    nextBoard = advanced.board;
    nextHazards = advanced.hazards;
    events.push(...advanced.events);

    const scripted = enqueueNextScriptedTelegraph(
      state.enemy,
      advanced.telegraphs,
      state.nextTelegraphSeq,
    );
    nextEnemy = scripted.enemy;
    nextTelegraphs = scripted.telegraphs;
    nextTelegraphSeq = scripted.nextTelegraphSeq;
    enqueuedTelegraph = scripted.events.length > 0;
    events.push(...scripted.events);
  }

  if (state.phase.wasDelayed) {
    events.push({
      type: 'ENEMY_SPEECH',
      tone: 'normal',
      textKey: 'enemyDelayed',
    });
  } else if (state.phase.didAttack) {
    events.push({
      type: 'ENEMY_SPEECH',
      tone: 'alert',
      textKey: 'attack',
      amount: state.phase.damageDealt,
    });
  } else if (hazardPaused) {
    events.push({
      type: 'ENEMY_SPEECH',
      tone: 'normal',
      textKey: 'hazardPaused',
    });
  } else if (skipPhaseTurnDecay) {
    // Preserve the phase-shift speech bubble emitted during resolution.
  } else if (state.enemy.turnCounter === 1) {
    events.push({
      type: 'ENEMY_SPEECH',
      tone: 'alert',
      textKey: 'telegraph',
    });
  } else if (enqueuedTelegraph) {
    events.push({
      type: 'ENEMY_SPEECH',
      tone: 'alert',
      textKey: 'hazardTelegraph',
    });
  }

  const nextTurnNumber = state.turnNumber + 1;
  events.push({ type: 'TURN_STARTED', turnNumber: nextTurnNumber });

  return {
    state: {
      ...state,
      turnNumber: nextTurnNumber,
      board: nextBoard,
      hazards: nextHazards,
      telegraphedHazards: nextTelegraphs,
      nextTelegraphSeq,
      player: { ...state.player, hp: nextPlayerHp },
      usedSkillThisTurn: false,
      lastLeaderEval: null,
      activeBuffs: decrementDefensiveBuffs(
        state.activeBuffs,
        state.phase.didAttack,
        config.shieldExpiryPolicy,
      ),
      enemy: {
        ...nextEnemy,
        gimmicks: skipPhaseTurnDecay
          ? nextEnemy.gimmicks
          : decrementEnemyGimmickTurns(nextEnemy.gimmicks),
      },
      skills: decrementSkillCooldowns(state.skills),
      phase: { kind: 'IDLE' },
    },
    events,
  };
}
