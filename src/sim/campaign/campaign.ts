import { DEFAULT_PLAYER_SETTINGS, gameplayForSettings } from '../../config/player-settings';
import {
  buildRunRoute,
  campaignThroughEngineRoom,
  DEFAULT_RUN_ROUTE,
} from '../../config/run-routes';
import type { DifficultyId } from '../../config/session-options';
import {
  buildFloorBattleConfig,
  createInitialRunState,
  getCurrentFloor,
  reduceRun,
} from '../../domain/run/run-reducer';
import type { RunBonusEffect, RunConfig, RunIntent, RunState } from '../../domain/run/run-types';
import type { ControlIntent, DomainEvent, GameConfig, GameState } from '../../domain/types';
import { chooseSkill, priorityTarget, reward, scoutSwap } from './choices';
import { chooseDrag, type Profile } from './moves';
import { observeTurn, type CampaignTurn } from './observe';

export const game = gameplayForSettings({ ...DEFAULT_PLAYER_SETTINGS, muted: true });
export const TURN_LIMIT = 30;

// Optional controlled replay after normal targeting, skill use and path selection.
// The hook supplies inputs only. No replacement boards, cooldowns or damage.
export type AdjustDrag = (
  battle: GameState,
  inputs: readonly ControlIntent[],
) => readonly ControlIntent[];

function playTurn(
  initial: RunState,
  run: RunConfig,
  config: GameConfig,
  withoutTemper: GameConfig,
  profile: Profile,
  adjust?: AdjustDrag,
) {
  let state = initial;
  const start = state.battle;
  if (start?.phase.kind !== 'IDLE') throw new Error('Expected a fresh turn');
  const events: DomainEvent[] = [];
  function send(intent: ControlIntent): GameState {
    const result = reduceRun(state, { type: 'BATTLE_INTENT', intent }, run, game);
    events.push(...result.battleEvents);
    state = result.state;
    const battle = result.clearedBattle ?? state.battle;
    if (!battle) throw new Error('Lost the terminal battle');
    return battle;
  }

  const target = profile === 'TACTICAL' ? priorityTarget(start) : start.encounter.targetId;
  let battle =
    target && target !== start.encounter.targetId
      ? send({ type: 'SELECT_TARGET', enemyId: target })
      : start;
  let move = chooseDrag(battle, config, profile);
  const slotIndex = chooseSkill(battle, config, profile, move.foundGoal);
  if (slotIndex !== null) {
    battle = send({ type: 'TRIGGER_SKILL_SLOT', slotIndex });
    move = chooseDrag(battle, config, profile);
  }
  const inputs = adjust ? adjust(battle, move.intents) : move.intents;
  for (const input of inputs) {
    battle = send(input);
    if (battle.phase.kind === 'RESOLVING') break;
  }
  const release = battle;
  // A resolving tick reveals at most one cluster. Stop on the first settled state.
  for (
    let i = 0;
    i < 200 && (battle.phase.kind === 'RESOLVING' || battle.phase.kind === 'ENEMY_ACTING');
    i++
  ) {
    battle = send({ type: 'TICK', dtMs: 500 });
  }
  if (!['IDLE', 'VICTORY', 'DEFEAT'].includes(battle.phase.kind)) throw new Error('Unsettled turn');
  return { state, trace: observeTurn(start, release, battle, events, config, withoutTemper) };
}

export function playFloor(
  initial: RunState,
  run: RunConfig,
  profile: Profile,
  options: { adjust?: AdjustDrag; bonus?: RunBonusEffect['kind'] } = {},
) {
  const floor = getCurrentFloor(initial, run);
  const dispatch = (state: RunState, intent: RunIntent) =>
    reduceRun(state, intent, run, game).state;
  const swap = profile === 'TACTICAL' ? scoutSwap(initial, run) : null;
  const scout = swap ? dispatch(initial, swap) : initial;
  const config = buildFloorBattleConfig(scout, run, game);
  const { atkBonusRate } = scout.runModifiers;
  const withoutTemper =
    atkBonusRate === 0
      ? config
      : buildFloorBattleConfig(
          { ...scout, runModifiers: { ...scout.runModifiers, atkBonusRate: 0 } },
          run,
          game,
        );
  let state = dispatch(scout, { type: 'START_FLOOR_BATTLE' });
  const turns: CampaignTurn[] = [];
  while (state.phase === 'BATTLE' && turns.length < TURN_LIMIT) {
    const result = playTurn(state, run, config, withoutTemper, profile, options.adjust);
    turns.push(result.trace);
    state = result.state;
  }
  const outcome: 'LIMIT' | 'DEFEAT' | 'CLEAR' =
    state.phase === 'BATTLE' ? 'LIMIT' : state.phase === 'RUN_DEFEAT' ? 'DEFEAT' : 'CLEAR';
  const pick =
    state.phase === 'DRAFT_REWARD' ||
    state.phase === 'BONUS_REWARD' ||
    state.phase === 'EVOLVE_REWARD'
      ? reward(state, run, profile, options.bonus)
      : null;
  const next = pick ? dispatch(state, pick) : state;
  if (pick && next.phase === state.phase) throw new Error('Reward was not accepted');
  const record = {
    floor: floor.floorNumber,
    badge:
      floor.badge ??
      (floor.encounter && floor.encounter.enemies.length > 1 ? 'formation' : 'normal'),
    party: config.party.map((u) => u.name),
    main: config.party[scout.leaderSlotIndex]?.mainAttr,
    atkBonusRate,
    hpIn: scout.playerHp,
    turns,
    outcome,
    floorHeal: state.lastFloorHealAmount + (next.playerHp - state.playerHp),
    hpOut: next.playerHp,
    swap,
    pick,
  };
  return { record, next, settled: state };
}

export function beginRun(difficulty: DifficultyId, seed: number, leaderSlot = 0) {
  return start(buildRunRoute(DEFAULT_RUN_ROUTE, difficulty, game.enemyPresets), seed, leaderSlot);
}

export function beginEngineAudit(difficulty: DifficultyId, seed: number, leaderSlot = 0) {
  return start(campaignThroughEngineRoom(difficulty), seed, leaderSlot);
}

function start(run: RunConfig, seed: number, leaderSlot: number) {
  const initial = createInitialRunState(run, game, seed);
  const state = reduceRun(
    initial,
    { type: 'SELECT_RUN_LEADER', slotIndex: leaderSlot },
    run,
    game,
  ).state;
  if (state.leaderSlotIndex !== leaderSlot) throw new Error('Invalid starting leader');
  return { run, state };
}

export function auditRun(difficulty: DifficultyId, seed: number, profile: Profile, leaderSlot = 0) {
  const { run, state: initial } = beginRun(difficulty, seed, leaderSlot);
  let state = initial;
  const floors = [];
  for (const floor of run.floors) {
    if (state.phase !== 'SCOUT' || floor !== getCurrentFloor(state, run))
      throw new Error('Invalid floor transition');
    const { record, next } = playFloor(state, run, profile);
    floors.push(record);
    state = next;
    if (record.outcome !== 'CLEAR') break;
  }
  if (state.phase !== 'RUN_VICTORY' && state.phase !== 'RUN_DEFEAT' && state.phase !== 'BATTLE') {
    throw new Error('Missing campaign ending');
  }
  const outcome: 'LIMIT' | 'RUN_DEFEAT' | 'RUN_VICTORY' =
    state.phase === 'BATTLE' ? 'LIMIT' : state.phase;
  return { seed, outcome, floors };
}

export type AuditRun = ReturnType<typeof auditRun>;
