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
  const members = enemies.map(({ id, preset }): EnemyState => {
    // No implicit owner for shared obstacles. Reject unsupported encounters before
    // applying any hazards, rather than silently inheriting the first actor's script.
    if (
      enemies.length > 1 &&
      (preset.gimmicks.length ||
        preset.phaseTransition ||
        preset.initialHazards?.length ||
        preset.initialTelegraphs?.length ||
        preset.hazardScript?.length)
    ) {
      throw new Error('Only ordinary enemies can form a group.');
    }
    return {
      id,
      presetId: preset.id,
      name: preset.name,
      attr: preset.attr,
      hp: preset.maxHp,
      maxHp: preset.maxHp,
      defense: preset.defense,
      turnCounter: preset.attackIntervalTurns,
      delayTurns: 0,
      attackIntervalTurns: preset.attackIntervalTurns,
      attackDamage: preset.attackDamage,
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
    enemies[i] = { ...enemy, hp: hpAfter };
  }
  const selected = enemies.find((enemy) => enemy.id === encounter.targetId && enemy.hp > 0);
  const targetId = (selected ?? enemies.find((enemy) => enemy.hp > 0))?.id ?? null;
  const won = encounter.victory === 'defeat_all' && targetId === null;
  return { encounter: { ...encounter, enemies, targetId }, events, won };
}

/** One visible countdown per living attacker. A delay freezes that actor's clock. */
export function nextAttack(enemy: EnemyState) {
  return {
    enemyId: enemy.id,
    turns: enemy.turnCounter + enemy.delayTurns,
    rawDamage: enemy.attackDamage,
  };
}

/** Schedule in formation order, independent of player target. Shields last for the whole enemy phase. */
export function advanceEnemyClocks(encounter: EncounterState, reduction: number) {
  const attacks: EnemyAttack[] = [];
  const wasDelayed = encounter.enemies.every((enemy) => enemy.hp <= 0 || enemy.delayTurns > 0);
  const enemies = encounter.enemies.map((enemy) => {
    if (enemy.hp <= 0) return enemy;
    if (enemy.delayTurns > 0) return { ...enemy, delayTurns: enemy.delayTurns - 1 };
    const { enemyId, turns, rawDamage } = nextAttack(enemy);
    if (turns > 1) return { ...enemy, turnCounter: turns - 1 };
    attacks.push({
      enemyId,
      rawDamage,
      damage: Math.max(1, Math.round(rawDamage * (1 - reduction))),
    });
    return { ...enemy, turnCounter: enemy.attackIntervalTurns };
  });
  return { encounter: { ...encounter, enemies }, attacks, wasDelayed };
}
