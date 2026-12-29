import { describe, expect, it } from 'vitest';
import { PROVISIONAL_CONFIG } from '../src/config/provisional';
import { createInitialState } from '../src/domain/reducer';
import { computeResolutionPlan } from '../src/domain/resolution';
import {
  createOrbId,
  type Board,
  type EnemyGimmick,
  type GameState,
  type OrbColor,
} from '../src/domain/types';

function boardFromGrid(rows: readonly (readonly OrbColor[])[]): Board {
  let seq = 1;
  return {
    dims: { rows: rows.length, cols: rows[0]?.length ?? 0 },
    cells: rows.map((row) =>
      row.map((color) => ({
        id: createOrbId(`r-${seq++}`),
        color,
        enhanced: false,
      })),
    ),
  };
}

function makeState(
  board: Board,
  enemyOverrides: Partial<GameState['enemy']> & { readonly gimmicks?: readonly EnemyGimmick[] },
  activeBuffs: GameState['activeBuffs'] = [],
): GameState {
  const base = createInitialState(PROVISIONAL_CONFIG, 100, 'basic');
  return {
    ...base,
    board,
    activeBuffs,
    enemy: {
      ...base.enemy,
      ...enemyOverrides,
    },
  };
}

describe('resolution pipeline contract', () => {
  it('orders attack packets as main (0..3) followed by sub (0..3) deterministically', () => {
    // 1 combo of each attack color spread without merging same colors.
    const board = boardFromGrid([
      ['fire', 'fire', 'fire', 'water', 'water', 'water'],
      ['wood', 'wood', 'wood', 'light', 'light', 'light'],
      ['dark', 'dark', 'dark', 'heal', 'wood', 'fire'],
      ['light', 'water', 'heal', 'fire', 'dark', 'wood'],
      ['water', 'heal', 'light', 'dark', 'heal', 'light'],
    ]);
    const state = makeState(board, { maxHp: 5000, hp: 5000, defense: 0 });
    const planA = computeResolutionPlan(state, PROVISIONAL_CONFIG, false, 0);
    const planB = computeResolutionPlan(state, PROVISIONAL_CONFIG, false, 0);

    expect(planA).toEqual(planB);
    const order = planA.packets.map((p) => `${p.isSub ? 'S' : 'M'}${p.slotIndex}`);
    expect(order).toEqual(['M0', 'M1', 'M2', 'M3', 'S0', 'S1', 'S2', 'S3']);
  });

  it('enforces priority: BYPASS_ABSORB > Absorb > Damage Void', () => {
    // Fire 3x3 square (pierces void for fire) against an enemy with BOTH fire absorb and low void.
    const fireSquare = boardFromGrid([
      ['fire', 'fire', 'fire', 'water', 'light', 'dark'],
      ['fire', 'fire', 'fire', 'wood', 'heal', 'water'],
      ['fire', 'fire', 'fire', 'light', 'dark', 'wood'],
      ['water', 'wood', 'light', 'dark', 'heal', 'water'],
      ['wood', 'light', 'dark', 'heal', 'water', 'wood'],
    ]);
    const gimmicks: readonly EnemyGimmick[] = [
      { kind: 'ATTRIBUTE_ABSORB', attr: 'fire', remainingTurns: 2 },
      { kind: 'DAMAGE_VOID', threshold: 200, remainingTurns: null },
    ];

    // Without BYPASS_ABSORB: fire is ABSORBED even though square_3x3 void pierce is active.
    const absorbedState = makeState(fireSquare, {
      attr: 'wood',
      maxHp: 3000,
      hp: 1500,
      defense: 0,
      gimmicks,
    });
    const absorbedPlan = computeResolutionPlan(absorbedState, PROVISIONAL_CONFIG, false, 0);
    expect(absorbedPlan.packets.every((p) => p.outcome === 'absorbed')).toBe(true);
    expect(absorbedPlan.enemyHpAfter).toBeGreaterThan(1500);

    // With BYPASS_ABSORB: absorb skipped, and square_3x3 pierces damage void.
    const bypassState = makeState(
      fireSquare,
      { attr: 'wood', maxHp: 3000, hp: 1500, defense: 0, gimmicks },
      [{ kind: 'BYPASS_ABSORB', sourceSlot: 2, remainingTurns: 1 }],
    );
    const bypassPlan = computeResolutionPlan(bypassState, PROVISIONAL_CONFIG, false, 0);
    expect(bypassPlan.packets.every((p) => p.outcome === 'hit')).toBe(true);
    expect(bypassPlan.piercedVoidAny).toBe(true);
    expect(bypassPlan.enemyHpAfter).toBeLessThan(1500);
  });

  it('voids large single hits when square_3x3 is absent', () => {
    const fireCross = boardFromGrid([
      ['water', 'fire', 'wood', 'light', 'dark', 'heal'],
      ['fire', 'fire', 'fire', 'wood', 'water', 'light'],
      ['light', 'fire', 'dark', 'heal', 'wood', 'water'],
      ['wood', 'dark', 'water', 'light', 'heal', 'dark'],
      ['heal', 'water', 'light', 'dark', 'wood', 'heal'],
    ]);
    const state = makeState(fireCross, {
      attr: 'wood',
      maxHp: 3000,
      hp: 3000,
      defense: 0,
      gimmicks: [{ kind: 'DAMAGE_VOID', threshold: 450, remainingTurns: null }],
    });
    const plan = computeResolutionPlan(state, PROVISIONAL_CONFIG, false, 0);
    const mainFirePacket = plan.packets.find((p) => p.slotIndex === 0 && !p.isSub);
    expect(mainFirePacket?.outcome).toBe('voided');
    expect(mainFirePacket?.finalDamage).toBe(0);
  });

  it('clamps normal lethal damage to HP 1 on resolve, then finishes with vertical_heal follow-up', () => {
    // 3x3 fire square + vertical heal column at col 5.
    const board = boardFromGrid([
      ['fire', 'fire', 'fire', 'water', 'dark', 'heal'],
      ['fire', 'fire', 'fire', 'wood', 'light', 'heal'],
      ['fire', 'fire', 'fire', 'dark', 'water', 'heal'],
      ['water', 'wood', 'light', 'dark', 'wood', 'heal'],
      ['wood', 'light', 'dark', 'water', 'light', 'heal'],
    ]);

    const noFollowUpBoard = boardFromGrid([
      ['fire', 'fire', 'fire', 'water', 'dark', 'light'],
      ['fire', 'fire', 'fire', 'wood', 'light', 'water'],
      ['fire', 'fire', 'fire', 'dark', 'water', 'dark'],
      ['water', 'wood', 'light', 'dark', 'wood', 'light'],
      ['wood', 'light', 'dark', 'water', 'light', 'wood'],
    ]);

    const gimmicks: readonly EnemyGimmick[] = [{ kind: 'RESOLVE', minHpRatio: 0.5 }];

    const surviveState = makeState(noFollowUpBoard, {
      attr: 'wood',
      maxHp: 1000,
      hp: 1000,
      defense: 0,
      gimmicks,
    });
    const survivePlan = computeResolutionPlan(surviveState, PROVISIONAL_CONFIG, false, 0);
    expect(survivePlan.resolveTriggered).toBe(true);
    expect(survivePlan.followUpDamage).toBe(0);
    expect(survivePlan.enemyHpAfter).toBe(1);

    const finishState = makeState(board, {
      attr: 'wood',
      maxHp: 1000,
      hp: 1000,
      defense: 0,
      gimmicks,
    });
    const finishPlan = computeResolutionPlan(finishState, PROVISIONAL_CONFIG, false, 0);
    expect(finishPlan.resolveTriggered).toBe(true);
    expect(finishPlan.followUpDamage).toBe(PROVISIONAL_CONFIG.verticalHealFixedDamage);
    expect(finishPlan.enemyHpAfter).toBe(0);
  });

  it('applies follow-up against healed HP when a later sub-attribute packet is absorbed', () => {
    // Main fire hits hard (slot 0) dropping enemy to HP 1 via resolve,
    // then sub water/wood... here slot 2 (water) is absorbed after slot 0 hits if enemy absorbs water?
    // To guarantee an absorbed packet comes AFTER a hit, use sub-attribute fire on slot 1 (S1)
    // while slot 0 doesn't match (no, fire is both M0 and S1): M0 hits wood? If M0 is light (M3)
    // and enemy absorbs fire: M3 hits first (wait, order is M0->M3->S0->S3).
    // Match light + fire where enemy absorbs dark (S2) and has resolve:
    // M0(fire), M3(light), S0(light) drop enemy to 1; S2(dark) gets absorbed healing enemy above 1;
    // then vertical_heal subtracts from the healed HP!
    const board = boardFromGrid([
      ['fire', 'fire', 'fire', 'light', 'light', 'heal'],
      ['water', 'dark', 'water', 'light', 'wood', 'heal'],
      ['wood', 'dark', 'light', 'wood', 'dark', 'heal'],
      ['light', 'dark', 'wood', 'water', 'light', 'heal'],
      ['water', 'wood', 'dark', 'light', 'water', 'heal'],
    ]);
    const state = makeState(board, {
      attr: 'wood',
      maxHp: 600,
      hp: 600,
      defense: 0,
      gimmicks: [
        { kind: 'ATTRIBUTE_ABSORB', attr: 'dark', remainingTurns: 2 },
        { kind: 'RESOLVE', minHpRatio: 0.5 },
      ],
    });
    const plan = computeResolutionPlan(state, PROVISIONAL_CONFIG, false, 0);
    const subDark = plan.packets.find((p) => p.isSub && p.attr === 'dark');
    expect(subDark?.outcome).toBe('absorbed');
    expect(plan.resolveTriggered).toBe(true);
    // Enemy was healed by subDark from HP 1 to (1 + absorbed), then followUp subtracted.
    const expectedAfter = Math.max(
      0,
      Math.min(600, 1 + (subDark?.finalDamage ?? 0)) - PROVISIONAL_CONFIG.verticalHealFixedDamage,
    );
    expect(plan.enemyHpAfter).toBe(expectedAfter);
  });
});
