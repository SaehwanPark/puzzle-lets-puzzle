import { focusEnemy, updateTarget } from '../src/domain/encounter';
import { describe, expect, it } from 'vitest';
import { PROVISIONAL_CONFIG } from '../src/config/provisional';
import {
  combineShieldReduction,
  evaluateLeaderTurn,
  resolveActiveLeader,
  resolveActiveParty,
} from '../src/domain/leader';
import { createInitialState, reduce } from '../src/domain/reducer';
import { computeResolutionPlan } from '../src/domain/resolution';
import { createOrbId, type Board, type GameState, type OrbColor } from '../src/domain/types';

function boardFromGrid(rows: readonly (readonly OrbColor[])[]): Board {
  let seq = 1;
  return {
    dims: { rows: rows.length, cols: rows[0]?.length ?? 0 },
    cells: rows.map((row) =>
      row.map((color) => ({
        id: createOrbId(`ld-${seq++}`),
        color,
        enhanced: false,
        lockHp: 0,
        blindTurns: 0,
      })),
    ),
  };
}

function advanceToIdle(start: GameState, config = PROVISIONAL_CONFIG): GameState {
  let cur = start;
  for (let i = 0; i < 40 && cur.phase.kind !== 'IDLE'; i += 1) {
    if (cur.phase.kind === 'VICTORY' || cur.phase.kind === 'DEFEAT') break;
    cur = reduce(cur, { type: 'TICK', dtMs: 500 }, config).state;
  }
  return cur;
}

describe('Slice 2c-1 leader skills & shield policy contracts', () => {
  it('resolves leaderPolicy (NONE / FIXED_SLOT / SELECTABLE_SLOT) and guards SELECT_LEADER_SLOT to IDLE', () => {
    const party = resolveActiveParty(PROVISIONAL_CONFIG, 'default');
    expect(resolveActiveLeader(party, 2, { kind: 'NONE' })).toBeNull();
    expect(resolveActiveLeader(party, 2, { kind: 'FIXED_SLOT', slotIndex: 0 })?.slotIndex).toBe(0);
    expect(resolveActiveLeader(party, 2, { kind: 'SELECTABLE_SLOT' })?.slotIndex).toBe(2);

    // SELECTABLE_SLOT allows switching in IDLE
    const start = createInitialState(PROVISIONAL_CONFIG, 123);
    expect(start.leaderSlotIndex).toBe(0);
    const switched = reduce(
      start,
      { type: 'SELECT_LEADER_SLOT', slotIndex: 2 },
      PROVISIONAL_CONFIG,
    );
    expect(switched.state.leaderSlotIndex).toBe(2);
    expect(switched.events).toContainEqual({
      type: 'LEADER_SLOT_CHANGED',
      slotIndex: 2,
      unitId: 'proto-abyss-breaker',
    });

    // Rejects switching while HOLDING or MOVING
    const holding = reduce(
      switched.state,
      { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 0 } },
      PROVISIONAL_CONFIG,
    ).state;
    const blockedInHolding = reduce(
      holding,
      { type: 'SELECT_LEADER_SLOT', slotIndex: 1 },
      PROVISIONAL_CONFIG,
    );
    expect(blockedInHolding.state.leaderSlotIndex).toBe(2);
    expect(blockedInHolding.events).toHaveLength(0);

    // Rejects switching when policy is FIXED_SLOT or NONE
    const fixedCfg = {
      ...PROVISIONAL_CONFIG,
      leaderPolicy: { kind: 'FIXED_SLOT' as const, slotIndex: 0 },
    };
    const blockedFixed = reduce(start, { type: 'SELECT_LEADER_SLOT', slotIndex: 3 }, fixedCfg);
    expect(blockedFixed.state.leaderSlotIndex).toBe(0);
    expect(blockedFixed.events).toHaveLength(0);
  });

  it('applies soft floor tiers, skill-used bonus, full-party base multiplier, and matching main-attr bonus', () => {
    // 3 colors including heal -> multicolor (slot 0, main fire) triggers floor (2.2x),
    // and with usedSkillThisTurn -> 2.2 * 1.2 = 2.64x.
    const threeColorBoard = boardFromGrid([
      ['fire', 'fire', 'fire', 'water', 'water', 'water'],
      ['heal', 'heal', 'heal', 'wood', 'light', 'dark'],
      ['dark', 'light', 'wood', 'light', 'dark', 'wood'],
      ['wood', 'dark', 'light', 'dark', 'wood', 'light'],
      ['light', 'wood', 'dark', 'wood', 'light', 'dark'],
    ]);
    const noSkyfallConfig = { ...PROVISIONAL_CONFIG, skyfall: false };
    const base = createInitialState(noSkyfallConfig, 10, 'basic');
    const stateFloor: GameState = { ...base, board: threeColorBoard, leaderSlotIndex: 0 };
    const planFloor = computeResolutionPlan(stateFloor, noSkyfallConfig, false, 0);
    expect(planFloor.leaderEval.triggeredTier).toBe('floor');
    expect(planFloor.leaderEval.atkMultiplier).toBe(2.2);

    // Fire main (slot 0) receives 2.2 * 1.2 (+20%), water main (slot 2) receives 2.2x (party-wide).
    const slot0Fire = planFloor.packets.find((p) => p.slotIndex === 0 && !p.isSub);
    const slot2Water = planFloor.packets.find((p) => p.slotIndex === 2 && !p.isSub);
    // 3 combos -> finalComboFactor = 1 + 2 * 0.25 = 1.5
    expect(slot0Fire?.rawDamage).toBe(Math.round(160 * 1.5 * 2.2 * 1.2));
    expect(slot2Water?.rawDamage).toBe(Math.round(150 * 1.5 * 2.2));

    // Skill-used turn boosts multicolor leader by ×1.2
    const planSkill = computeResolutionPlan(
      { ...stateFloor, usedSkillThisTurn: true },
      noSkyfallConfig,
      false,
      0,
    );
    expect(planSkill.leaderEval.skillBonusApplied).toBe(true);
    expect(planSkill.leaderEval.atkMultiplier).toBe(2.64);

    // All 4 provisional leaders define a floor tier below full
    const party = resolveActiveParty(PROVISIONAL_CONFIG, 'default');
    for (const unit of party) {
      expect(unit.leaderSkill?.tiers.some((t) => t.tier === 'full')).toBe(true);
      expect(unit.leaderSkill?.tiers.some((t) => t.tier === 'floor')).toBe(true);
    }

    // Heal cross leader (slot 3): cross -> full (4.5x, 40% reduction); heal 3 -> floor (2.2x, 20%)
    const healCrossBoard = boardFromGrid([
      ['water', 'heal', 'wood', 'light', 'dark', 'fire'],
      ['heal', 'heal', 'heal', 'water', 'wood', 'light'],
      ['light', 'heal', 'dark', 'fire', 'water', 'wood'],
      ['wood', 'dark', 'water', 'light', 'fire', 'dark'],
      ['fire', 'water', 'light', 'dark', 'wood', 'fire'],
    ]);
    const healLeader = party.find((u) => u.slotIndex === 3) ?? null;
    const crossPlan = computeResolutionPlan(
      { ...base, board: healCrossBoard, leaderSlotIndex: 3 },
      noSkyfallConfig,
      false,
      0,
    );
    const crossEval = evaluateLeaderTurn(healLeader, crossPlan.clusters, false, noSkyfallConfig);
    expect(crossEval.triggeredTier).toBe('full');
    expect(crossEval.atkMultiplier).toBe(4.5);
    expect(crossEval.damageReductionRate).toBe(0.4);
  });

  it('applies leader bonusCombos to both damage combo scaling and COMBO_ABSORB checks', () => {
    // Water 1 full row (6 orbs) with shape leader (slot 2, main water):
    // full tier -> 4.0x, +2C -> effectiveCombos = 3 (1 + 2).
    const rowBoard = boardFromGrid([
      ['water', 'water', 'water', 'water', 'water', 'water'],
      ['fire', 'wood', 'light', 'dark', 'heal', 'fire'],
      ['wood', 'light', 'dark', 'heal', 'fire', 'wood'],
      ['light', 'dark', 'heal', 'fire', 'wood', 'light'],
      ['dark', 'heal', 'fire', 'wood', 'light', 'dark'],
    ]);
    const base = createInitialState(PROVISIONAL_CONFIG, 20, 'combo_absorb');
    const state: GameState = {
      ...base,
      board: rowBoard,
      leaderSlotIndex: 2,
      encounter: updateTarget(base, {
        attr: 'dark',
        defense: 0,
        gimmicks: [{ kind: 'COMBO_ABSORB', threshold: 2, remainingTurns: 3 }],
      }),
    };

    const plan = computeResolutionPlan(state, PROVISIONAL_CONFIG, false, 0);
    expect(plan.baseCombos).toBe(1);
    expect(plan.leaderEval.bonusCombos).toBe(2);
    expect(plan.totalCombos).toBe(3);

    // Threshold is 2, effectiveCombos is 3 -> NOT absorbed!
    const slot2Water = plan.packets.find((p) => p.slotIndex === 2 && !p.isSub);
    expect(slot2Water?.outcome).toBe('hit');

    // Damage uses effectiveCombos=3 (1.5x), row bonus (1.25x), extra orbs (1 + 3*0.25 = 1.75x),
    // leader 4.0x and matching main-attr water bonus 1.2x.
    const expectedRaw = Math.round(150 * 1.75 * 1.5 * 1.25 * 4.0 * 1.2);
    expect(slot2Water?.rawDamage).toBe(expectedRaw);

    // Final countup snapshot matches attack packet rawDamage.
    const finalUnitSnap = plan.countupSteps[plan.countupSteps.length - 1]?.units.find(
      (u) => u.slotIndex === 2,
    );
    expect(finalUnitSnap?.mainDamage).toBe(expectedRaw);
  });

  it('adds active leader bonusMoveTimeMs when entering MOVING', () => {
    const start = createInitialState(PROVISIONAL_CONFIG, 30, 'basic', 'default', 1);
    const holding = reduce(
      start,
      { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 0 } },
      PROVISIONAL_CONFIG,
    ).state;
    const moving = reduce(
      holding,
      { type: 'MOVE_CURSOR', at: { row: 0, col: 1 }, diagonalLock: false, phaseHover: false },
      PROVISIONAL_CONFIG,
    ).state;

    expect(moving.phase.kind).toBe('MOVING');
    if (moving.phase.kind === 'MOVING') {
      expect(moving.phase.remainingMs).toBe(PROVISIONAL_CONFIG.turnDurationMs + 1500);
      expect(moving.phase.maxDurationMs).toBe(PROVISIONAL_CONFIG.turnDurationMs + 1500);
    }
  });

  it('isolates shieldStackMode (multiplicative vs max) and shieldExpiryPolicy (until_enemy_attack vs per_turn)', () => {
    // multiplicative: 1 - (1 - 0.35) * (1 - 0.4) = 0.61; max: max(0.35, 0.4) = 0.4
    expect(combineShieldReduction(0.35, 0.4, 'multiplicative', 0.65)).toBe(0.61);
    expect(combineShieldReduction(0.35, 0.4, 'max', 0.65)).toBe(0.4);
    expect(combineShieldReduction(0.6, 0.4, 'multiplicative', 0.65)).toBe(0.65);

    const cleanBoard = boardFromGrid([
      ['water', 'wood', 'light', 'dark', 'heal', 'water'],
      ['wood', 'dark', 'heal', 'light', 'wood', 'dark'],
      ['light', 'heal', 'water', 'dark', 'light', 'wood'],
      ['dark', 'light', 'wood', 'heal', 'water', 'light'],
      ['heal', 'water', 'dark', 'wood', 'light', 'dark'],
    ]);

    const runNoComboTurn = (state: GameState, config = PROVISIONAL_CONFIG): GameState => {
      let cur = reduce(state, { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 0 } }, config).state;
      cur = reduce(
        cur,
        { type: 'MOVE_CURSOR', at: { row: 0, col: 1 }, diagonalLock: false, phaseHover: false },
        config,
      ).state;
      cur = reduce(cur, { type: 'GRAB_OR_RELEASE', at: { row: 0, col: 1 } }, config).state;
      return advanceToIdle(cur, config);
    };

    // until_enemy_attack (default): 1T shield stays after non-attack turn, reduces next attack, then expires.
    const startUntil = {
      ...createInitialState(PROVISIONAL_CONFIG, 40, 'basic'),
      board: cleanBoard,
    };
    const shieldedUntil = reduce(
      startUntil,
      { type: 'TRIGGER_SKILL_SLOT', slotIndex: 3 },
      PROVISIONAL_CONFIG,
    ).state;
    const afterNonAttack = runNoComboTurn(shieldedUntil);
    expect(focusEnemy(afterNonAttack).turnCounter).toBe(1);
    expect(afterNonAttack.activeBuffs.some((b) => b.kind === 'SHIELD')).toBe(true);

    const hpBeforeAttack = afterNonAttack.player.hp;
    const afterAttack = runNoComboTurn(afterNonAttack);
    // Attack 18 reduced by 35% -> Math.round(18 * 0.65) = 12
    expect(hpBeforeAttack - afterAttack.player.hp).toBe(12);
    expect(afterAttack.activeBuffs.some((b) => b.kind === 'SHIELD')).toBe(false);

    // per_turn: 1T shield expires after non-attack turn, so next attack hits for full 18.
    const perTurnCfg = { ...PROVISIONAL_CONFIG, shieldExpiryPolicy: 'per_turn' as const };
    const startPerTurn = {
      ...createInitialState(perTurnCfg, 40, 'basic'),
      board: cleanBoard,
    };
    const shieldedPerTurn = reduce(
      startPerTurn,
      { type: 'TRIGGER_SKILL_SLOT', slotIndex: 3 },
      perTurnCfg,
    ).state;
    const afterNonAttackPerTurn = runNoComboTurn(shieldedPerTurn, perTurnCfg);
    expect(afterNonAttackPerTurn.activeBuffs.some((b) => b.kind === 'SHIELD')).toBe(false);
    const hpBeforePerTurnAttack = afterNonAttackPerTurn.player.hp;
    const afterAttackPerTurn = runNoComboTurn(afterNonAttackPerTurn, perTurnCfg);
    expect(hpBeforePerTurnAttack - afterAttackPerTurn.player.hp).toBe(18);
  });

  it('keeps idleSkillStartsTimer: false behavior explicit and supports true when configured', () => {
    const start = createInitialState(PROVISIONAL_CONFIG, 50, 'basic');
    const idleDefault = reduce(
      start,
      { type: 'TRIGGER_SKILL_SLOT', slotIndex: 3 },
      PROVISIONAL_CONFIG,
    );
    expect(PROVISIONAL_CONFIG.idleSkillStartsTimer).toBe(false);
    expect(idleDefault.state.phase.kind).toBe('IDLE');
    expect(idleDefault.state.usedSkillThisTurn).toBe(true);

    const startOnIdleCfg = { ...PROVISIONAL_CONFIG, idleSkillStartsTimer: true };
    const idleStarts = reduce(start, { type: 'TRIGGER_SKILL_SLOT', slotIndex: 3 }, startOnIdleCfg);
    expect(idleStarts.state.phase.kind).toBe('MOVING');
  });

  it('triggers combo and shape leader floor tiers at 3+ combos (matching multicolor/heal entry line)', () => {
    const noSkyfallConfig = { ...PROVISIONAL_CONFIG, skyfall: false };
    const threeMatch3Board = boardFromGrid([
      ['fire', 'fire', 'fire', 'light', 'dark', 'wood'],
      ['water', 'water', 'water', 'wood', 'light', 'dark'],
      ['heal', 'heal', 'heal', 'dark', 'wood', 'light'],
      ['wood', 'light', 'dark', 'light', 'dark', 'wood'],
      ['dark', 'wood', 'light', 'wood', 'light', 'dark'],
    ]);
    const twoMatch3Board = boardFromGrid([
      ['fire', 'fire', 'fire', 'light', 'dark', 'wood'],
      ['water', 'water', 'water', 'wood', 'light', 'dark'],
      ['light', 'dark', 'wood', 'dark', 'wood', 'light'],
      ['wood', 'light', 'dark', 'light', 'dark', 'wood'],
      ['dark', 'wood', 'light', 'wood', 'light', 'dark'],
    ]);
    const baseShape = createInitialState(noSkyfallConfig, 60, 'basic', 'default', 2);
    const shapeThree = computeResolutionPlan(
      { ...baseShape, board: threeMatch3Board },
      noSkyfallConfig,
      false,
      0,
    );
    expect(shapeThree.baseCombos).toBe(3);
    expect(shapeThree.leaderEval.triggeredTier).toBe('floor');
    expect(shapeThree.leaderEval.atkMultiplier).toBe(2.2);

    const shapeTwo = computeResolutionPlan(
      { ...baseShape, board: twoMatch3Board },
      noSkyfallConfig,
      false,
      0,
    );
    expect(shapeTwo.baseCombos).toBe(2);
    expect(shapeTwo.leaderEval.triggeredTier).toBe('none');
    expect(shapeTwo.leaderEval.atkMultiplier).toBe(1);

    const baseCombo = createInitialState(noSkyfallConfig, 60, 'basic', 'default', 1);
    const comboThree = computeResolutionPlan(
      { ...baseCombo, board: threeMatch3Board },
      noSkyfallConfig,
      false,
      0,
    );
    expect(comboThree.baseCombos).toBe(3);
    expect(comboThree.leaderEval.triggeredTier).toBe('floor');
    expect(comboThree.leaderEval.atkMultiplier).toBe(2.2);

    const comboTwo = computeResolutionPlan(
      { ...baseCombo, board: twoMatch3Board },
      noSkyfallConfig,
      false,
      0,
    );
    expect(comboTwo.baseCombos).toBe(2);
    expect(comboTwo.leaderEval.triggeredTier).toBe('none');
    expect(comboTwo.leaderEval.atkMultiplier).toBe(1);
  });
});
