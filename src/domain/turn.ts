import { refillClearedCells } from './matching';
import {
  activeShieldReduction,
  computeResolutionPlan,
  decrementDefensiveBuffs,
  decrementEnemyGimmickTurns,
  decrementOffensiveBuffs,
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

function chooseResolutionSpeech(
  plan: ResolutionPlan,
  enemyHpAfter: number,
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

  const gravityPolicy = config.skyfall ? 'allow' : config.skyfallOffGravityMatchPolicy;
  const refilled = refillClearedCells(
    state.board,
    plan.clusters,
    state.rngState,
    state.nextOrbSeq,
    gravityPolicy,
    config.minHealOrbsAfterRefill,
  );

  const baseUpdated: GameState = {
    ...state,
    rngState: refilled.rngState,
    nextOrbSeq: refilled.nextOrbSeq,
    board: refilled.board,
    activeBuffs: nextBuffs,
    enemy: { ...state.enemy, hp: plan.enemyHpAfter },
    player: { ...state.player, hp: healedPlayerHp },
    lastComboCount: plan.totalCombos,
    lastDamageDealt: plan.totalNetDamage,
  };

  const speech = chooseResolutionSpeech(plan, plan.enemyHpAfter);
  events.push({ type: 'ENEMY_SPEECH', ...speech });

  if (plan.enemyHpAfter <= 0) {
    events.push({ type: 'BATTLE_WON' });
    return {
      state: { ...baseUpdated, phase: { kind: 'VICTORY' } },
      events,
    };
  }

  const decrementedCounter = state.enemy.turnCounter - 1;
  const shouldAttack = decrementedCounter <= 0;
  const nextCounter = shouldAttack ? state.enemy.attackIntervalTurns : decrementedCounter;
  const rawEnemyDamage = shouldAttack ? state.enemy.attackDamage : 0;
  const shieldReductionRate = shouldAttack
    ? activeShieldReduction(nextBuffs, config.maxShieldReduction)
    : 0;
  const damageDealt = shouldAttack
    ? Math.max(1, Math.round(rawEnemyDamage * (1 - shieldReductionRate)))
    : 0;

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
        rawDamage: rawEnemyDamage,
        damageDealt,
        shieldReductionRate,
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
        rawDamage: state.phase.rawDamage,
        shieldReductionRate: state.phase.shieldReductionRate,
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
      activeBuffs: decrementDefensiveBuffs(state.activeBuffs),
      enemy: {
        ...state.enemy,
        gimmicks: decrementEnemyGimmickTurns(state.enemy.gimmicks),
      },
      skills: decrementSkillCooldowns(state.skills),
      phase: { kind: 'IDLE' },
    },
    events,
  };
}
