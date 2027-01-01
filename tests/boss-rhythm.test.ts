import { expect, it } from 'vitest';
import { bossPose } from '../src/adapters/three25d/galleryMotion';
import { bossIntent } from '../src/adapters/svelte/boss-intent';
import {
  PROVISIONAL_CONFIG as config,
  PROVISIONAL_RUN_CONFIG,
  projectRunConfigForDifficulty,
} from '../src/config';
import type { DifficultyId } from '../src/config/session-options';
import { withTrialOpener } from '../src/config/trial-openers';
import { advanceEnemyClocks, focusEnemy } from '../src/domain/encounter';
import { findMatches } from '../src/domain/matching';
import { createFloorScoutPreview } from '../src/domain/run/run-reducer';
import { replay } from './replay-opener';

function trial(difficulty: DifficultyId) {
  const run = projectRunConfigForDifficulty(
    PROVISIONAL_RUN_CONFIG,
    difficulty,
    config.enemyPresets,
  );
  const variant = withTrialOpener(run, 'boss', difficulty);
  const game = replay(variant);
  expect(variant.floors[1]).toBe(run.floors[1]);
  expect(createFloorScoutPreview(game.scout, variant, config).encounter).toEqual(
    game.battle.encounter,
  );
  return game;
}

it('P4a easy warns for three turns, protects 1 HP even after mitigation and gives three free turns', () => {
  const game = trial('easy');
  expect(game.battle.telegraphedHazards).toEqual([]);
  expect(focusEnemy(game.battle).gimmicks).toEqual([]);
  expect(bossIntent(game.turn(0, 1), config)).toMatchObject({
    turns: 3,
    dueTurn: 4,
    attack: { rawDamage: 24 },
  });
  game.turn(1, 0);
  const ready = game.turn(0, 1);
  // Boundary fixture. At one HP the heavy still fires, with zero damage after the cap.
  const capped = { action: 'heavy', rawDamage: 24, beforeSurvivalCap: 16, damage: 0 };
  const lowHp = {
    ...ready,
    player: { ...ready.player, hp: 1 },
    activeBuffs: [
      { kind: 'SHIELD' as const, sourceSlot: 3, reductionRate: 0.35, remainingTurns: 1 },
    ],
  };
  expect(bossIntent(lowHp, config)).toMatchObject({
    attack: capped,
    hpAfter: 1,
    risk: '생존 보호',
  });
  expect(advanceEnemyClocks(ready.encounter, 0.35, 1).attacks).toMatchObject([capped]);
  const hit = game.turn(1, 0);
  expect(hit.player.hp).toBe(86);
  expect(bossIntent(hit, config)).toMatchObject({ stage: 'opening', turns: 4, dueTurn: 8 });
  expect(
    [game.turn(0, 1), game.turn(1, 0), game.turn(0, 1), game.turn(1, 0)].map((b) => b.player.hp),
  ).toEqual([86, 86, 86, 76]);
});

it('P4a normal applies its lock, telegraphs 42 and allows two full moves before the next normal hit', () => {
  const game = trial('normal');
  const charge = game.turn(0, 1);
  expect(charge.board.cells[2]?.[5]?.lockHp).toBe(1);
  expect(bossIntent(charge, config)).toMatchObject({
    stage: 'charge',
    turns: 2,
    dueTurn: 3,
    hp: 104,
    hpAfter: 62,
  });
  expect(
    [game.turn(1, 0), game.turn(0, 1), game.turn(1, 0), game.turn(0, 1), game.turn(1, 0)].map(
      (b) => b.player.hp,
    ),
  ).toEqual([104, 62, 62, 62, 46]);
});

function hardBeforeBlow() {
  const game = trial('hard');
  game.turn(0, 1);
  game.turn(1, 0);
  return game;
}

it('P4a hard punishes ignoring the warning but a direct heart match can survive without skills', () => {
  const miss = hardBeforeBlow();
  expect(bossIntent(miss.battle, config)).toMatchObject({
    risk: '치명',
    hp: 102,
    hpAfter: 0,
    turns: 1,
    dueTurn: 3,
    attack: { rawDamage: 108, damage: 108 },
  });
  miss.turn(0, 1);
  expect(miss.state.phase).toBe('RUN_DEFEAT');
  const heal = hardBeforeBlow();
  heal.release(18, 19, 20, 14, 8, 9, 10, 11, 17, 23, 22);
  // The three hearts are present before gravity/refill. Survival doesn't require a skyfall.
  expect(findMatches(heal.battle.board).find((m) => m.color === 'heal')?.cells).toHaveLength(3);
  expect(bossIntent(heal.battle, config)).toMatchObject({ hp: 120, hpAfter: 12 });
  expect(heal.settle().player.hp).toBe(12);
});

it('P6c1 hard 4242 scores the last three hearts once and leaves no forced match after the heavy', () => {
  const game = hardBeforeBlow();
  expect(game.battle.player.hp).toBe(102);
  game.release(18, 19, 20, 21, 22);
  expect(game.battle.phase).toMatchObject({
    kind: 'RESOLVING',
    plan: {
      baseCombos: 1,
      totalCombos: 1,
      totalHeal: 18,
      totalNetDamage: 0,
      leaderEval: { triggeredTier: 'none' },
    },
  });
  const next = game.settle();
  expect(game.events.filter((e) => e.type === 'COMBO_RESOLVED')).toHaveLength(1);
  expect(game.events).toContainEqual({ type: 'PLAYER_HEALED', amount: 18, hp: 120 });
  expect(next.player.hp).toBe(12);
  expect(focusEnemy(next)).toMatchObject({ hp: 9000, attackCycle: { stage: 'opening' } });
  expect(next.board.cells.flat().filter((o) => o.color === 'heal')).toHaveLength(2);
  expect(findMatches(next.board)).toHaveLength(0);
});

it('P4a displays the shield, resolved heal and actual pending heavy before opening the window', () => {
  const game = trial('hard');
  const pose = () => bossPose(focusEnemy(game.battle), game.battle.phase);
  expect(pose()).toBe('Idle');
  game.turn(0, 1);
  expect(pose()).toBe('Telegraph');
  game.turn(1, 0);
  expect(pose()).toBe('Aligned');
  game.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 3 });
  const attack = { action: 'heavy', rawDamage: 108, damage: 70 };
  expect(bossIntent(game.battle, config)).toMatchObject({
    kind: 'forecast',
    attack,
    hp: 102,
    hpAfter: 32,
  });
  game.release(0, 1);
  expect(bossIntent(game.battle, config)).toMatchObject({ attack, hp: 120, hpAfter: 50 });
  for (let i = 0; i < 12 && game.battle.phase.kind === 'RESOLVING'; i++)
    game.send({ type: 'TICK', dtMs: 250 });
  expect(bossIntent(game.battle, config)).toMatchObject({
    kind: 'impact',
    attack,
    hp: 120,
    hpAfter: 50,
  });
  // The next stage is already in the clock, but the blow hasn't landed.
  expect(focusEnemy(game.battle).attackCycle?.stage).toBe('opening');
  expect(pose()).toBe('Aligned');
  const opening = game.settle();
  expect(pose()).toBe('Opening');
  expect(game.events.filter((e) => e.type === 'ENEMY_ATTACKED')).toMatchObject([
    { action: 'normal', damage: 18 },
    { ...attack, playerHp: 50, shieldReductionRate: 0.35 },
  ]);
  expect(bossIntent(opening, config)).toMatchObject({
    stage: 'opening',
    turns: 2,
    attack: { damage: 18 },
  });
  expect(game.turn(1, 0).player.hp).toBe(50);
});

it('P4a lets a lethal attack during charge cancel the pending heavy and award one draft', () => {
  const game = hardBeforeBlow();
  game.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 });
  game.release(0, 1, 2, 3, 4, 5, 11, 10, 9, 8, 7, 6, 12);
  expect(bossIntent(game.battle, config)).toBeNull();
  game.settle();
  expect(game.state.phase).toBe('DRAFT_REWARD');
  expect(game.events.filter((e) => e.type === 'BATTLE_WON')).toHaveLength(1);
  expect(game.events.filter((e) => e.type === 'ENEMY_ATTACKED')).toHaveLength(1);
});
