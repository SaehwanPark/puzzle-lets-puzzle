import { expect, it } from 'vitest';
import { buildUpcomingBossSummary } from '../src/adapters/svelte/formatters';
import { buildFloorSteps } from '../src/adapters/svelte/view-models';
import { resolveEnemyArchetype } from '../src/adapters/three25d/enemyArchetype';
import { stageForFloor, stageTheme } from '../src/adapters/three25d/zoneTheme';
import { PROVISIONAL_CONFIG as config, PROVISIONAL_RUN_CONFIG as legacy } from '../src/config';
import { decodeCheckpoint, encodeCheckpoint } from '../src/config/campaign-checkpoint';
import { DEFAULT_PLAYER_SETTINGS } from '../src/config/player-settings';
import { resolveFloorVictory } from '../src/domain/run/run-rewards';
import {
  createFloorScoutPreview,
  getUpcomingBossPreview,
  reduceRun,
} from '../src/domain/run/run-reducer';
import { campaignThroughEngineRoom, buildRunRoute } from '../src/config/run-routes';
import type { DifficultyId } from '../src/config/session-options';
import { focusEnemy } from '../src/domain/encounter';
import { replay } from './replay-opener';

const gallery = (level: DifficultyId) => buildRunRoute('gallery', level, config.enemyPresets);

it('P6a keeps the old route and projects one gallery with separate attack, defense and board data', () => {
  expect(buildRunRoute('standard', 'hard', config.enemyPresets)).toBe(legacy);
  expect(legacy.floors).toHaveLength(15);
  const [easy, normal, hard] = [gallery('easy'), gallery('normal'), gallery('hard')];
  for (const { floors } of [easy, normal, hard]) {
    expect(floors).toHaveLength(10);
    expect(floors.filter((f) => f.exit).map((f) => f.floorNumber)).toEqual([10]);
    expect(floors.flatMap((f) => f.badge ?? [])).toEqual(['mid_boss', 'rest', 'elite', 'boss']);
    expect(buildFloorSteps(floors, 5, 'SCOUT').every((s) => s.zoneIndex === 1)).toBe(true);
    for (const floor of floors) {
      expect(stageForFloor(floor)).toMatchObject({ zone: 1, backdrop: 'gallery' });
      expect(floor.encounter?.enemies.every((e) => e.figure)).toBe(true);
    }
  }
  for (const floor of easy.floors) {
    for (const { preset } of floor.encounter?.enemies ?? []) {
      expect(preset).toMatchObject({ gimmicks: [], initialHazards: [], initialTelegraphs: [] });
      if (preset.attackCycle) expect(preset.attackCycle.heavyLeavesOneHp).toBe(true);
    }
  }
  const [mid, high] = [normal, hard].map((run) =>
    run.floors.map((f) => f.encounter?.enemies.map((e) => e.preset)),
  );
  expect(mid?.[6]?.map((e) => e.initialTelegraphs?.length)).toEqual([1, 0]);
  expect(high?.[6]?.map((e) => e.initialTelegraphs?.[0]?.turnsUntilApply)).toEqual([1, 2]);
  expect(mid?.[7]?.[0]?.gimmicks).toMatchObject([
    { kind: 'COMBO_ABSORB', threshold: 1, remainingTurns: 2 },
  ]);
  expect(high?.[8]?.[0]?.initialHazards).toMatchObject([{ kind: 'wire', remainingTurns: 3 }]);
  expect(mid?.[9]?.[0]).toMatchObject({ gimmicks: [], attackCycle: { heavyDamage: 42 } });
  expect(high?.[9]?.[0]).toMatchObject({
    gimmicks: [{ kind: 'RESOLVE' }],
    attackCycle: { heavyDamage: 108 },
  });
});

it('P6a easy 4242 rewards one direct match, leaves a miss empty and lets the player recover', () => {
  const game = replay(gallery('easy'));
  game.release(0, 1, 2);
  expect(game.battle.phase).toMatchObject({
    kind: 'RESOLVING',
    plan: { baseCombos: 1, totalCombos: 1, skyfallWaveReveals: [expect.anything()] },
  });
  expect(game.settle().lastDamageDealt).toBe(371);
  expect(focusEnemy(game.battle).hp).toBe(579);
  const retry = replay(gallery('easy'));
  expect(retry.turn(0, 1).lastDamageDealt).toBe(0);
  expect(retry.turn(1, 0).lastDamageDealt).toBe(0);
  expect(retry.turn(0, 1)).toMatchObject({ lastDamageDealt: 0, player: { hp: 115 } });
  expect(retry.turn(7, 8)).toMatchObject({ lastComboCount: 2, player: { hp: 115 } });
  expect(retry.state).toMatchObject({
    phase: 'DRAFT_REWARD',
    playerHp: 120,
    lastFloorHealAmount: 5,
  });
});

it('P6a only offers recovery or temper when an authored draft runs out of candidates', () => {
  // The current four drafts cannot exhaust the real pool. Isolate D → R on the same opener.
  const run = gallery('easy');
  const game = replay({ ...run, unitPool: [] });
  game.turn(0, 1);
  game.turn(7, 8);
  expect(game.state.phase).toBe('BONUS_REWARD');
  expect(game.state.pendingBonusOptions.map((option) => option.id)).toEqual(['restore', 'temper']);
  game.dispatch({ type: 'PICK_RUN_BONUS', bonusId: 'restore' });
  expect(game.state).toMatchObject({ phase: 'SCOUT', floorIndex: 1, playerHp: 120 });
});

// Share identical pointer and roster decisions up to the branching reward.
function reachGalleryReward(game: ReturnType<typeof replay>) {
  const { turn, dispatch, send } = game;
  const start = () => dispatch({ type: 'START_FLOOR_BATTLE' });
  const draft = (index: number) =>
    dispatch({ type: 'PICK_DRAFT_UNIT', unitId: game.state.pendingDraftUnitIds[index] ?? '' });
  const swap = (index: number) =>
    dispatch({
      type: 'SWAP_ROSTER_UNIT',
      activeSlotIndex: 1,
      benchUnitId: game.state.benchUnitIds[index] ?? '',
    });
  const skill = (slotIndex: number) => send({ type: 'TRIGGER_SKILL_SLOT', slotIndex });
  const temper = () => dispatch({ type: 'PICK_RUN_BONUS', bonusId: 'temper' });
  const evolve = (slot: number, branch: 'A' | 'B') =>
    dispatch({ type: 'PICK_EVOLUTION', unitId: game.state.activeUnitIds[slot] ?? '', branch });
  const sweep = () => turn(0, 1, 2, 3, 4, 5, 11, 10, 9, 8, 7, 6);

  turn(0, 1);
  turn(7, 8);
  draft(0);
  swap(0);
  start();
  expect(game.state.activeUnitIds[1]).toBe('proto-gravity-surveyor');
  skill(0);
  turn(0, 1, 2, 3, 4, 5);
  turn(12, 13, 14, 15, 16, 17, 23, 22, 21, 20, 19, 18);
  expect(game.state.restedUnitIds).toEqual(['proto-chrono-walker']);
  temper();
  swap(0);
  start();
  send({ type: 'SELECT_TARGET', enemyId: 'watch-b' });
  expect(turn(8, 14).encounter.enemies.map((e) => e.hp)).toEqual([1600, 1763]);
  turn(11, 10, 9);
  skill(0);
  sweep();
  expect(game.state).toMatchObject({ phase: 'DRAFT_REWARD', lastFloorHealAmount: 25 });
  draft(1);
  swap(1);
  start();
  skill(1);
  turn(16, 17);
  turn(26, 27, 21, 20);
  skill(1);
  turn(22, 16);
  turn(17, 16);
  temper();
  start();
  turn(26, 27);
  skill(1);
  turn(0, 1);
  expect(turn(0, 1).player.hp).toBe(38);
  skill(1);
  turn(0, 1);
  expect(game.state).toMatchObject({ phase: 'EVOLVE_REWARD', playerHp: 68 });
  evolve(0, 'A');
  start();
  // The 6F actor is selected by the spawn even under a misleading legacy name and floor.
  expect(
    resolveEnemyArchetype({ ...focusEnemy(game.battle), name: '천칭 최종체', id: 'ember' }, 15),
  ).toBe('enemy_gallery_patrol');
  skill(0);
  turn(0, 1, 2, 3, 4, 5);
  expect(game.state).toMatchObject({
    phase: 'DRAFT_REWARD',
    playerHp: 120,
    lastFloorHealAmount: 52,
  });
  draft(0);
  start();
  turn(13, 19, 20, 21, 22);
  turn(9, 15, 21);
  skill(1);
  turn(0, 1);
  temper();
  start();
  skill(2);
  skill(0);
  sweep();
  draft(1);
  start();
  turn(22, 21, 27, 26);
  turn(10, 11);
  skill(1);
  turn(21, 27);
  temper();
  start();
  skill(0);
  sweep();
  expect(focusEnemy(game.battle)).toMatchObject({ hp: 1, attackCycle: { stage: 'charge' } });
  turn(0, 1);
  skill(3);
  expect(turn(1, 0).player.hp).toBe(50);
  expect(focusEnemy(game.battle).attackCycle?.stage).toBe('opening');
  skill(1);
  turn(0, 1);
  return { start, draft, swap, skill, temper, evolve };
}

it('P6a hard 4242 takes real inputs through both pairs, rest, two evolutions and one victory', () => {
  const game = replay(gallery('hard'));
  const { start, evolve } = reachGalleryReward(game);
  expect(game.state).toMatchObject({
    phase: 'EVOLVE_REWARD',
    lastFloorHealAmount: 0,
    playerHp: 80,
  });
  evolve(2, 'B');
  expect(game.state).toMatchObject({
    floorIndex: 9,
    phase: 'RUN_VICTORY',
    totalTurnsPlayed: 27,
    playerHp: 80,
    runModifiers: { atkBonusRate: 0.4 },
    evolvedUnits: { 'proto-fire-painter': 'A', 'proto-abyss-breaker': 'B' },
  });
  evolve(2, 'B');
  start();
  expect(game.events.filter((e) => e.type === 'RUN_WON')).toHaveLength(1);
  expect(game.events.filter((e) => e.type === 'FLOOR_CLEARED').map((e) => e.floorNumber)).toEqual([
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
  ]);
});

it('P6b separates the engine deck, staggered trio and finite linked strike across the three settings', () => {
  for (const [level, defense, turns, heavy] of [
    ['easy', 25, 1, '4턴째 강타 5 + 19 = 24'],
    ['normal', 160, 2, '3턴째 강타 10 + 54 = 64'],
    ['hard', 340, 3, '3턴째 강타 16 + 100 = 116'],
  ] as const) {
    const run = campaignThroughEngineRoom(level);
    const wing = run.floors.slice(10);
    expect(wing).toHaveLength(10);
    expect(run.floors.flatMap((f) => (f.exit ? [f.floorNumber] : []))).toEqual([20]);
    expect(wing.flatMap((f) => f.badge ?? [])).toEqual([
      'elite',
      'mid_boss',
      'rest',
      'elite',
      'boss',
    ]);
    expect(wing.map((f) => f.reward.kind)).toEqual([
      'draft_3',
      'bonus_choice',
      'draft_3',
      'bonus_choice',
      'bonus_choice',
      'draft_3',
      'bonus_choice',
      'draft_3',
      'bonus_choice',
      'evolve_choice',
    ]);
    expect(wing[5]?.interFloorHealRatio).toBe(0.5);
    for (const floor of wing) {
      const stage = stageForFloor(floor);
      expect(stage).toMatchObject({ zone: 2, backdrop: 'engine' });
      expect(stageTheme(stage).showBackdropRings).toBe(false);
      if (level === 'easy') {
        for (const { preset } of floor.encounter?.enemies ?? []) {
          expect(preset).toMatchObject({ gimmicks: [], initialHazards: [], initialTelegraphs: [] });
          if (preset.attackCycle) expect(preset.attackCycle.heavyLeavesOneHp).toBe(true);
        }
      }
    }
    const trio = wing[2]?.encounter?.enemies;
    expect(trio?.map((e) => [e.figure, e.preset.attackIntervalTurns])).toEqual([
      ['patrol', 2],
      ['rotor', 3],
      ['patrol', 4],
    ]);
    const pair = wing[9]?.encounter?.enemies;
    expect(pair?.map((e) => e.figure)).toEqual(['gate', 'pendulum']);
    expect(pair?.[0]?.allyGuard).toEqual({
      targetId: 'overload-b',
      defenseBonus: defense,
      remainingTurns: turns,
    });
    const forecast = getUpcomingBossPreview(17, run, config);
    if (!forecast) throw new Error('Missing 18F warning');
    expect(forecast.hazardKinds).toEqual(level === 'hard' ? ['lock'] : []);
    const summary = buildUpcomingBossSummary(forecast);
    expect(summary.subline).toContain('과부하 거상');
    expect(summary.chips.map((c) => c.label)).toEqual(
      expect.arrayContaining([
        `장벽 중계체 → 과부하 거상 방어 +${defense} · ${turns}턴`,
        heavy + ' (경감 전)',
      ]),
    );
  }
});

it('P6b skips an empty final evolution without offering a heal or another floor', () => {
  // Isolate the final reward on a known two-input opener. This is not a second 20F run.
  const run = campaignThroughEngineRoom('easy');
  const [opener] = run.floors;
  const last = run.floors.at(-1);
  if (!opener || !last) throw new Error('Missing campaign boundary');
  const game = replay({
    ...run,
    evolutionCatalog: {},
    floors: [{ ...opener, reward: last.reward, exit: 'checkpoint' }],
  });
  game.turn(0, 1);
  game.turn(7, 8);
  expect(game.state).toMatchObject({
    phase: 'RUN_VICTORY',
    lastFloorHealAmount: 0,
    pendingBonusOptions: [],
  });
  expect(game.events.filter((e) => e.type === 'RUN_WON')).toHaveLength(1);
});

it('P8a hard 4242 keeps the first twenty battles and heals once before entering the spire', () => {
  const run = buildRunRoute('campaign', 'hard', config.enemyPresets);
  const game = replay(run);
  const { start, draft, swap, skill, evolve, temper } = reachGalleryReward(game);
  const { turn, send } = game;
  const before = game.state;
  expect(before).toMatchObject({
    phase: 'EVOLVE_REWARD',
    floorIndex: 9,
    lastFloorHealAmount: 30,
    playerHp: 110,
    totalTurnsPlayed: 27,
    runModifiers: { atkBonusRate: 0.4 },
  });
  expect(game.events.some((e) => e.type === 'RUN_WON')).toBe(false);
  evolve(2, 'B');
  expect(game.state).toMatchObject({
    phase: 'SCOUT',
    floorIndex: 10,
    playerHp: 110,
    runSeed: 4242,
    draftRngState: before.draftRngState,
    activeUnitIds: before.activeUnitIds,
    benchUnitIds: before.benchUnitIds,
    unitCooldowns: before.unitCooldowns,
    evolvedUnits: { 'proto-fire-painter': 'A', 'proto-abyss-breaker': 'B' },
  });
  const preview = createFloorScoutPreview(game.state, run, config);
  start();
  expect(game.battle.board).toEqual(preview.board);
  expect(game.battle.skills.map((s) => s.remainingCooldown)).toEqual([0, 2, 0, 2]);
  expect(game.battle.player.hp).toBe(110);
  expect(resolveEnemyArchetype(focusEnemy(game.battle), 11)).toBe('enemy_engine_rotor');
  turn(19, 25);
  turn(19, 20);
  draft(1);
  start();

  const lowRow = () => turn(24, 25, 26, 27, 28, 29, 23);
  const highRows = () => turn(0, 1, 2, 3, 4, 5, 11, 10, 9, 8, 7, 6, 12);
  skill(0);
  lowRow();
  turn(11, 10, 9, 8);
  temper();
  start();
  send({ type: 'SELECT_TARGET', enemyId: 'rotors-b' });
  skill(1);
  expect(turn(0, 1).encounter.enemies.map((e) => e.hp)).toEqual([185, 2184, 0]);
  skill(0);
  turn(6, 7, 8, 9, 10, 11, 17, 16, 15, 14, 13, 12);
  draft(0);
  start();
  turn(15, 16);
  skill(1);
  turn(6, 7);
  temper();
  start();

  // Let the void expire without bringing a piercing unit. Take the heavy, then counter.
  expect(turn(18, 12).lastDamageDealt).toBe(0);
  expect(focusEnemy(turn(0, 1)).gimmicks).toHaveLength(0);
  expect(turn(1, 0).player.hp).toBe(20);
  skill(1);
  skill(0);
  lowRow();
  expect(game.state).toMatchObject({ phase: 'BONUS_REWARD', playerHp: 50 });
  temper();
  swap(4);
  start();
  turn(20, 26);
  turn(4, 3, 2);
  expect(game.state).toMatchObject({
    lastFloorHealAmount: 60,
    playerHp: 110,
    unitCooldowns: { 'proto-crimson-smelter': 0 },
  });
  draft(2);
  start();

  skill(1);
  turn(13, 14);
  skill(0);
  turn(0, 1, 2, 8, 7, 6, 12, 13, 14, 15);
  turn(12, 13, 14, 15, 16, 17, 23, 22, 21, 20, 19, 18, 24);
  highRows();
  temper();
  swap(4);
  start();
  turn(25, 26, 20);
  skill(1);
  expect(turn(0, 1).encounter.enemies.map((e) => e.hp)).toEqual([0, 6631]);
  skill(0);
  highRows();
  draft(2);
  start();
  expect(turn(19, 25)).toMatchObject({ lastComboCount: 3, lastDamageDealt: 0 });
  skill(2);
  skill(1);
  turn(20, 26);
  temper();
  start();

  send({ type: 'SELECT_TARGET', enemyId: 'overload-b' });
  expect(turn(4, 10).player.hp).toBe(100);
  expect(
    game.events.some(
      (e) =>
        e.type === 'ATTACK_PACKET_RESOLVED' &&
        e.packet.targetId === 'overload-b' &&
        e.packet.guardedBy?.ownerId === 'overload-a',
    ),
  ).toBe(true);
  turn(0, 1);
  skill(3);
  const opened = turn(1, 0);
  expect(opened.player.hp).toBe(25);
  expect(opened.encounter.enemies[0]?.allyGuard).toBeNull();
  expect(opened.encounter.enemies.map((e) => e.attackCycle?.stage)).toEqual(['opening', 'opening']);
  skill(1);
  skill(0);
  const turnStart = game.state;
  lowRow();
  // Settle exactly the same battle as a terminal v0.23.0 room, without a second playthrough.
  const prior = campaignThroughEngineRoom('hard');
  expect(game.battle.player.hp).toBe(25);
  const terminal = resolveFloorVictory(
    turnStart,
    game.battle,
    game.state.leaderSlotIndex,
    prior,
    [],
  ).state;
  expect(terminal).toMatchObject({ phase: 'EVOLVE_REWARD', lastFloorHealAmount: 0, playerHp: 25 });
  const pick = { type: 'PICK_EVOLUTION', unitId: 'proto-crimson-smelter', branch: 'A' } as const;
  expect(reduceRun(terminal, pick, prior, config).state).toMatchObject({
    phase: 'RUN_VICTORY',
    playerHp: 25,
  });

  expect(game.state).toMatchObject({
    phase: 'EVOLVE_REWARD',
    lastFloorHealAmount: 30,
    playerHp: 55,
  });
  evolve(1, 'A');
  evolve(1, 'A');
  expect(game.state).toMatchObject({
    phase: 'SCOUT',
    floorIndex: 20,
    totalTurnsPlayed: 54,
    playerHp: 55,
    runModifiers: { atkBonusRate: 0.9 },
    evolvedUnits: {
      'proto-fire-painter': 'A',
      'proto-abyss-breaker': 'B',
      'proto-crimson-smelter': 'A',
    },
  });
  expect(game.state.roster).toHaveLength(12);
  expect(game.events.filter((e) => e.type === 'FLOOR_CLEARED').map((e) => e.floorNumber)).toEqual(
    run.floors.slice(0, 20).map((f) => f.floorNumber),
  );
  expect(game.events.filter((e) => e.type === 'UNIT_EVOLVED' && e.floorNumber === 20)).toHaveLength(
    1,
  );
  expect(game.events.some((e) => e.type === 'RUN_WON')).toBe(false);
  const text = encodeCheckpoint(
    game.state,
    { ...DEFAULT_PLAYER_SETTINGS, difficulty: 'hard' },
    run,
    'damaged',
  );
  const saved = decodeCheckpoint(text);
  if (saved.kind !== 'ready') throw new Error('Missing 21F checkpoint');
  expect(saved.state).toEqual(game.state);
  expect(saved.state.playerHp).toBe(55);
  const resumed = replay(run, saved.state);
  const direct = replay(run, game.state);
  expect(resumed.state).toEqual(direct.state);
  expect(resumed.turn(5, 4, 10, 16)).toEqual(direct.turn(5, 4, 10, 16));
  expect(resumed.events).toEqual(direct.events);
});
