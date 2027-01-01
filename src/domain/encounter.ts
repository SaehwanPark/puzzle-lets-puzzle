import type {
  DomainEvent,
  EncounterDef,
  EncounterState,
  EnemyAttack,
  EnemyState,
  GameState,
  ResolutionPlan,
} from './types';

export function createEncounter(def: EncounterDef): EncounterState {
  const { enemies, victory } = def;
  const ids = new Set(enemies.map((spawn) => spawn.id));
  if (ids.size !== enemies.length || ids.has('')) {
    throw new Error('Encounter requires distinct non-empty enemy IDs.');
  }
  const guarded = new Set<string>();
  const members = enemies.map(({ id, preset, allyGuard, figure }): EnemyState => {
    if (allyGuard) {
      const { targetId, defenseBonus, remainingTurns } = allyGuard;
      if (
        targetId === id ||
        !ids.has(targetId) ||
        guarded.has(targetId) ||
        ![defenseBonus, remainingTurns].every((n) => Number.isSafeInteger(n) && n > 0)
      ) {
        throw new Error(
          'A guard requires one living ally, one source and a finite positive bonus and duration.',
        );
      }
      guarded.add(targetId);
    }
    for (const g of [...preset.gimmicks, ...(preset.phaseTransition?.gimmicksReplace ?? [])]) {
      if (
        (g.kind === 'ATTRIBUTE_ABSORB' || g.kind === 'COMBO_ABSORB') &&
        (!Number.isSafeInteger(g.remainingTurns) || g.remainingTurns <= 0)
      ) {
        throw new Error('Absorption requires a finite positive turn count.');
      }
    }
    const guardAfterTurn = preset.phaseTransition?.voidAfterTurn;
    if (
      guardAfterTurn &&
      ![guardAfterTurn.threshold, guardAfterTurn.remainingTurns].every(
        (n) => Number.isSafeInteger(n) && n > 0,
      )
    ) {
      throw new Error('Delayed damage void needs a finite positive threshold and duration.');
    }
    const cycle = preset.attackCycle;
    if (cycle) {
      const values = [
        preset.attackIntervalTurns,
        preset.attackDamage,
        cycle.chargeTurns,
        cycle.heavyDamage,
        cycle.openingTurns,
      ];
      if (values.some((v) => !Number.isSafeInteger(v) || v <= 0)) {
        throw new Error('Attack stages need finite positive turn counts and damage.');
      }
    }
    return {
      id,
      presetId: preset.id,
      ...(figure ? { figure } : {}),
      ...(allyGuard ? { allyGuard: { ...allyGuard } } : {}),
      name: preset.name,
      attr: preset.attr,
      hp: preset.maxHp,
      maxHp: preset.maxHp,
      defense: preset.defense,
      turnCounter: preset.attackIntervalTurns,
      delayTurns: 0,
      attackIntervalTurns: preset.attackIntervalTurns,
      attackDamage: preset.attackDamage,
      ...(cycle ? { attackCycle: { ...cycle, stage: 'normal' as const } } : {}),
      gimmicks: preset.gimmicks.map((g) => ({ ...g })),
      hazardScript: (preset.hazardScript ?? []).map((s) => ({ ...s })),
      hazardScriptCursor: 0,
      ...(preset.phaseTransition
        ? {
            phaseTransition: preset.phaseTransition,
            phaseTransitionTriggered: false,
          }
        : {}),
    };
  });
  return { victory, enemies: members, targetId: enemies[0].id };
}

/** The defeated first member remains available for the single-enemy result and HUD. */
export function focusEnemy({ encounter }: Pick<GameState, 'encounter'>): EnemyState {
  const enemy =
    encounter.targetId === null
      ? encounter.enemies[0]
      : encounter.enemies.find((member) => member.id === encounter.targetId);
  if (!enemy) throw new Error('Invalid encounter target.');
  return enemy;
}

export function encounterHp({ encounter }: Pick<GameState, 'encounter'>): number {
  return encounter.enemies.reduce((sum, enemy) => sum + enemy.hp, 0);
}

/** Updates one member without changing formation order. Only resolution can deal lethal damage. */
export function updateTarget(
  { encounter }: Pick<GameState, 'encounter'>,
  patch: Partial<EnemyState>,
): EncounterState {
  return {
    ...encounter,
    enemies: encounter.enemies.map((enemy) =>
      enemy.id === encounter.targetId ? { ...enemy, ...patch, id: enemy.id } : enemy,
    ),
  };
}

export function selectTarget(state: GameState, enemyId: string): GameState {
  const { encounter } = state;
  if (
    state.phase.kind !== 'IDLE' ||
    encounter.targetId === enemyId ||
    !encounter.enemies.some((enemy) => enemy.id === enemyId && enemy.hp > 0)
  )
    return state;
  return { ...state, encounter: { ...encounter, targetId: enemyId } };
}

export function settleHits(encounter: EncounterState, plan: ResolutionPlan) {
  const events: DomainEvent[] = [];
  const enemies = [...encounter.enemies];
  for (const { enemyId, hpAfter } of plan.enemyResults) {
    const i = enemies.findIndex((enemy) => enemy.id === enemyId);
    const enemy = enemies[i];
    if (!enemy) throw new Error('Unknown damage target.');
    const amount = enemy.hp - hpAfter;
    if (amount > 0) {
      events.push({
        type: 'ENEMY_DAMAGED',
        enemyId,
        amount,
        totalCombos: plan.totalCombos,
        remainingHp: hpAfter,
      });
    }
    // Keep the slot for targeting history and the KO card. A dead actor owns no effects.
    enemies[i] =
      hpAfter === 0 && enemies.length > 1
        ? { ...enemy, hp: 0, gimmicks: [], delayTurns: 0, hazardScript: [] }
        : { ...enemy, hp: hpAfter };
  }
  for (const [i, owner] of enemies.entries()) {
    const guard = owner.allyGuard;
    if (
      guard &&
      (!owner.hp || !enemies.some((ally) => ally.id === guard.targetId && ally.hp > 0))
    ) {
      enemies[i] = { ...owner, allyGuard: null };
    }
  }
  const selected = enemies.find((enemy) => enemy.id === encounter.targetId && enemy.hp > 0);
  const targetId = (selected ?? enemies.find((enemy) => enemy.hp > 0))?.id ?? null;
  const won = encounter.victory === 'defeat_all' && targetId === null;
  return { encounter: { ...encounter, enemies, targetId }, events, won };
}

/** One visible countdown per living attacker. A delay freezes that actor's clock. */
export function nextAttack(enemy: EnemyState) {
  const cycle = enemy.attackCycle;
  // An opening is entirely safe, including its last turn. The normal wind-up follows it.
  const windUp = cycle?.stage === 'opening' ? enemy.attackIntervalTurns : 0;
  return {
    enemyId: enemy.id,
    turns: enemy.turnCounter + enemy.delayTurns + windUp,
    rawDamage: cycle?.stage === 'charge' ? cycle.heavyDamage : enemy.attackDamage,
  };
}

/** Preview and settlement use the same rounding and post-shield survival rule. */
export function incomingAttack(
  enemy: EnemyState,
  reduction: number,
  playerHp: number,
): EnemyAttack {
  const { enemyId, rawDamage } = nextAttack(enemy);
  const mitigated = Math.max(1, Math.round(rawDamage * (1 - reduction)));
  const cycle = enemy.attackCycle;
  if (!cycle) return { enemyId, rawDamage, damage: mitigated };
  const heavy = cycle.stage === 'charge';
  const damage =
    heavy && cycle.heavyLeavesOneHp ? Math.min(mitigated, Math.max(0, playerHp - 1)) : mitigated;
  return {
    enemyId,
    rawDamage,
    damage,
    action: heavy ? 'heavy' : 'normal',
    ...(damage < mitigated ? { beforeSurvivalCap: mitigated } : {}),
  };
}

function advanceStage(enemy: EnemyState): EnemyState {
  const cycle = enemy.attackCycle;
  if (!cycle) return { ...enemy, turnCounter: enemy.attackIntervalTurns };
  switch (cycle.stage) {
    case 'normal':
      return {
        ...enemy,
        turnCounter: cycle.chargeTurns,
        attackCycle: { ...cycle, stage: 'charge' },
      };
    case 'charge':
      return {
        ...enemy,
        turnCounter: cycle.openingTurns,
        attackCycle: { ...cycle, stage: 'opening' },
      };
    case 'opening':
      return {
        ...enemy,
        turnCounter: enemy.attackIntervalTurns,
        attackCycle: { ...cycle, stage: 'normal' },
      };
  }
}

/** One hit at a time, in formation order. Damage and actual HP lost can differ. */
export function settleIncoming(attacks: readonly EnemyAttack[], hp: number) {
  const hits: { attack: EnemyAttack; playerHp: number }[] = [];
  let hpAfter = hp;
  let damage = 0;
  for (const attack of attacks) {
    if (hpAfter <= 0) break;
    hpAfter = Math.max(0, hpAfter - attack.damage);
    damage += attack.damage;
    hits.push({ attack, playerHp: hpAfter });
  }
  return { hits, hp, hpAfter, damage };
}

/** Schedule in formation order, independent of player target. Shields last for the whole enemy phase. */
export function advanceEnemyClocks(encounter: EncounterState, reduction: number, playerHp: number) {
  const attacks: EnemyAttack[] = [];
  const delayedEnemyIds: string[] = [];
  const enemies = encounter.enemies.map((enemy) => {
    if (enemy.hp <= 0) return enemy;
    if (enemy.delayTurns > 0) {
      delayedEnemyIds.push(enemy.id);
      return { ...enemy, delayTurns: enemy.delayTurns - 1 };
    }
    if (enemy.turnCounter > 1) return { ...enemy, turnCounter: enemy.turnCounter - 1 };
    if (enemy.attackCycle?.stage !== 'opening') {
      const attack = incomingAttack(enemy, reduction, playerHp);
      attacks.push(attack);
      playerHp -= attack.damage;
    }
    return advanceStage(enemy);
  });
  const wasDelayed = delayedEnemyIds.length === enemies.filter((e) => e.hp > 0).length;
  return { encounter: { ...encounter, enemies }, attacks, wasDelayed, delayedEnemyIds };
}
