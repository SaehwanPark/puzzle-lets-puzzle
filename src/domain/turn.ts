import {
  advanceEnemyClocks,
  focusEnemy,
  nextAttack,
  settleHits,
  settleIncoming,
} from './encounter';
import { applyEnemyPhaseTransition } from './enemy-phase';
import {
  advanceTelegraphedHazards,
  cleanseAllDarkOnBoard,
  clearAllLocksOnBoard,
  decrementCellHazards,
  decrementOrbBlindTurns,
  enqueueNextScriptedTelegraph,
} from './hazards';
import { resolveActiveParty } from './leader';
import { refillClearedCells } from './matching';
import {
  computeResolutionPlan,
  decrementDefensiveBuffs,
  decrementEnemyGimmickTurns,
  defenseAgainstAttack,
  hasHazardPause,
} from './resolution';
import type {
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
  won: boolean,
  clearedLocksByL: boolean,
  cleansedDarkByCross: boolean,
): {
  readonly tone: SpeechTone;
  readonly textKey: string;
  readonly comboCount?: number;
  readonly amount?: number;
} {
  if (won) {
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
  const {
    hp: healedPlayerHp,
    buffs: nextBuffs,
    reduction,
  } = defenseAgainstAttack(state, config, plan);

  if (plan.totalHeal > 0) {
    events.push({
      type: 'PLAYER_HEALED',
      amount: plan.totalHeal,
      hp: healedPlayerHp,
    });
  }

  if (plan.lShapeShieldRate > 0) {
    events.push({
      type: 'SHIELD_GAINED',
      reductionRate: plan.lShapeShieldRate,
      source: 'l_shape',
    });
  }

  plan.packets.forEach((packet, packetIndex) => {
    events.push({ type: 'ATTACK_PACKET_RESOLVED', packetIndex, packet });
  });

  if (plan.followUpTargetId) {
    const target = plan.enemyResults.find((enemy) => enemy.enemyId === plan.followUpTargetId);
    if (target)
      events.push({
        type: 'FOLLOW_UP_RESOLVED',
        enemyId: target.enemyId,
        amount: plan.followUpDamage,
        remainingHp: target.hpAfter,
      });
  }

  const hits = settleHits(state.encounter, plan);
  events.push(...hits.events);
  // Final per-ID HP is known only after all strikes and the single follow-up.
  // A queued warning can be cancelled. Placed hazards no longer belong to its caster.
  const telegraphedHazards =
    hits.encounter.enemies.length === 1
      ? state.telegraphedHazards
      : state.telegraphedHazards.filter((telegraph) => {
          const alive = hits.encounter.enemies.some((e) => e.id === telegraph.ownerId && e.hp > 0);
          if (!alive)
            events.push({ type: 'HAZARD_CANCELLED', enemyId: telegraph.ownerId, telegraph });
          return alive;
        });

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
    encounter: hits.encounter,
    telegraphedHazards,
    player: { ...state.player, hp: healedPlayerHp },
    lastComboCount: plan.totalCombos,
    lastDamageDealt: plan.totalNetDamage,
  };

  const speech = chooseResolutionSpeech(plan, hits.won, clearedLocksByL, cleansedDarkByCross);
  events.push({ type: 'ENEMY_SPEECH', ...speech });

  if (hits.won) {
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

  const clocks = advanceEnemyClocks(afterPhaseState.encounter, reduction, healedPlayerHp);
  return {
    state: {
      ...afterPhaseState,
      encounter: clocks.encounter,
      phase: {
        kind: 'ENEMY_ACTING',
        timerMs: config.enemyActionDurationMs,
        attacks: clocks.attacks,
        wasDelayed: clocks.wasDelayed,
        shieldReductionRate: clocks.attacks.length ? reduction : 0,
        transitionedEnemyIds: phaseResult.transitionedEnemyIds,
        delayedEnemyIds: clocks.delayedEnemyIds,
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
  const {
    hits,
    hpAfter: nextPlayerHp,
    damage: damageDealt,
  } = settleIncoming(state.phase.attacks, state.player.hp);
  const didAttack = hits.length > 0;
  for (const { attack, playerHp } of hits) {
    events.push({
      type: 'ENEMY_ATTACKED',
      ...attack,
      shieldReductionRate: state.phase.shieldReductionRate,
      playerHp,
    });
  }

  if (nextPlayerHp <= 0) {
    events.push({
      type: 'ENEMY_SPEECH',
      tone: 'alert',
      textKey: 'attack',
      amount: damageDealt,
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

  const { transitionedEnemyIds, delayedEnemyIds } = state.phase;
  const transitioned = transitionedEnemyIds.length > 0;
  const hazardPaused = hasHazardPause(state.activeBuffs);
  const frozen = new Set([...transitionedEnemyIds, ...delayedEnemyIds]);
  if (hazardPaused) for (const enemy of state.encounter.enemies) frozen.add(enemy.id);

  // A transition already handled board aging. Apply arriving O after decay,
  // then let each free actor queue its own next warning, in formation order.
  const advanced = advanceTelegraphedHazards(
    transitioned ? state.board : decrementOrbBlindTurns(state.board),
    transitioned ? state.hazards : decrementCellHazards(state.hazards),
    state.telegraphedHazards,
    config,
    frozen,
  );
  events.push(...advanced.events);
  let nextTelegraphs = advanced.telegraphs;
  let nextTelegraphSeq = state.nextTelegraphSeq;
  const enemies = state.encounter.enemies.map((owner) => {
    // Support is finite G, not an action. Neither delay, pause nor a phase change extends it.
    const guard = owner.allyGuard;
    const enemy = guard
      ? {
          ...owner,
          allyGuard:
            guard.remainingTurns > 1
              ? { ...guard, remainingTurns: guard.remainingTurns - 1 }
              : null,
        }
      : owner;
    if (enemy.hp <= 0 || transitionedEnemyIds.includes(enemy.id)) return enemy;
    // Delay and pause freeze warnings, never extend absorption or damage void.
    const { pendingVoid, ...actor } = enemy;
    const gimmicks = decrementEnemyGimmickTurns(actor.gimmicks);
    // Never arm on the shift itself. The next move resolves in full before
    // the announced void starts, with its entire duration still available.
    if (pendingVoid) gimmicks.push(pendingVoid);
    const current = { ...actor, gimmicks };
    if (frozen.has(enemy.id)) return current;
    const scripted = enqueueNextScriptedTelegraph(current, nextTelegraphs, nextTelegraphSeq);
    nextTelegraphs = scripted.telegraphs;
    nextTelegraphSeq = scripted.nextTelegraphSeq;
    events.push(...scripted.events);
    return scripted.enemy;
  });

  if (state.phase.wasDelayed) {
    events.push({
      type: 'ENEMY_SPEECH',
      tone: 'normal',
      textKey: 'enemyDelayed',
    });
  } else if (didAttack) {
    events.push({
      type: 'ENEMY_SPEECH',
      tone: 'alert',
      textKey: 'attack',
      amount: damageDealt,
    });
  } else if (hazardPaused) {
    events.push({
      type: 'ENEMY_SPEECH',
      tone: 'normal',
      textKey: 'hazardPaused',
    });
  } else if (transitioned) {
    // Preserve the phase-shift speech bubble emitted during resolution.
  } else if (nextAttack(focusEnemy(state)).turns === 1) {
    events.push({
      type: 'ENEMY_SPEECH',
      tone: 'alert',
      textKey: 'telegraph',
    });
  } else if (nextTelegraphSeq !== state.nextTelegraphSeq) {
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
      board: advanced.board,
      hazards: advanced.hazards,
      telegraphedHazards: nextTelegraphs,
      nextTelegraphSeq,
      player: { ...state.player, hp: nextPlayerHp },
      usedSkillThisTurn: false,
      lastLeaderEval: null,
      activeBuffs: decrementDefensiveBuffs(state.activeBuffs, didAttack, config.shieldExpiryPolicy),
      encounter: { ...state.encounter, enemies },
      skills: decrementSkillCooldowns(state.skills),
      phase: { kind: 'IDLE' },
    },
    events,
  };
}
