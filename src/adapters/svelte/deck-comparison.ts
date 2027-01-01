import { getAttributeRelation } from '../../domain/attributes';
import {
  getLeaderBonusMoveTimeMs,
  getLeaderRotateCooldownMs,
  resolveActiveLeader,
} from '../../domain/leader';
import { computeResolutionPlan } from '../../domain/resolution';
import { runSkillStatus } from '../../domain/run/run-battle-bridge';
import {
  buildFloorBattleConfig,
  reduceRun,
  resolveRunActiveUnits,
  RUN_PARTY_PRESET_ID,
} from '../../domain/run/run-reducer';
import type { FloorScoutPreview, RunConfig, RunState } from '../../domain/run/run-types';
import { chargeBrushSubs } from '../../domain/turn';
import type { Attribute, Board, EnemyPresetConfig, GameConfig } from '../../domain/types';
import { compareCounters } from './deck-counters';
import { exampleBoard, type DeckExample } from './deck-examples';

/** Both sides face the same floor. Discard all events and never dispatch from a preview. */
export function previewRosterSwap(
  state: RunState,
  runConfig: RunConfig,
  gameConfig: GameConfig,
  unitId: string,
  activeSlotIndex: number,
) {
  const current =
    state.phase === 'DRAFT_REWARD'
      ? reduceRun(state, { type: 'PICK_DRAFT_UNIT', unitId }, runConfig, gameConfig).state
      : state;
  if (current.phase !== 'SCOUT') return null;

  const proposed = reduceRun(
    current,
    { type: 'SWAP_ROSTER_UNIT', activeSlotIndex, benchUnitId: unitId },
    runConfig,
    gameConfig,
  ).state;
  return proposed === current ? null : { current, proposed };
}

/** Run projection includes evolutions, key assignment and the run's attack bonus exactly once. */
function evaluateDeck(
  state: RunState,
  runConfig: RunConfig,
  gameConfig: GameConfig,
  enemy: EnemyPresetConfig,
  board: Board,
) {
  const config = buildFloorBattleConfig(state, runConfig, gameConfig);
  const partyPresetId = RUN_PARTY_PRESET_ID;
  const { party } = config;
  const { leaderSlotIndex } = state;
  const leader = resolveActiveLeader(party, leaderSlotIndex, config.leaderPolicy);
  const player = { hp: state.playerHp, maxHp: state.maxPlayerHp };
  const plan = computeResolutionPlan(
    {
      board,
      player,
      partyPresetId,
      leaderSlotIndex,
      enemy: { ...enemy, hp: enemy.maxHp },
      activeBuffs: [],
      usedSkillThisTurn: false,
      // Inert values. Skyfall is off and no run seed or board is ever passed in.
      rngState: 0,
      nextOrbSeq: 0,
    },
    { ...config, skyfall: false },
    false,
    0,
  );
  const skills = party.map((unit) => ({
    unit,
    slotIndex: unit.slotIndex,
    ...runSkillStatus(state, runConfig.benchRestPrecharge, unit.id),
  }));
  const charged = chargeBrushSubs({ skills, partyPresetId }, plan, config);
  const slots = skills.map((slot, i) => ({
    ...slot,
    afterLeader: charged[i]?.remainingCooldown ?? slot.remainingCooldown,
    relation: getAttributeRelation(slot.unit.mainAttr, enemy.attr),
  }));
  return {
    leader,
    slots,
    plan,
    healed: Math.min(plan.totalHeal, player.maxHp - player.hp),
    moveBonusMs: getLeaderBonusMoveTimeMs(config, partyPresetId, leaderSlotIndex),
    rotateMs: getLeaderRotateCooldownMs(config, partyPresetId, leaderSlotIndex),
  };
}

export function compareDecks(
  state: RunState,
  runConfig: RunConfig,
  gameConfig: GameConfig,
  preview: FloorScoutPreview | null,
  unitId: string,
  slot: number,
  example: DeckExample,
  color?: Attribute,
) {
  if (!preview) return null;
  const pair = previewRosterSwap(state, runConfig, gameConfig, unitId, slot);
  if (!pair || runConfig.floors[pair.current.floorIndex]?.id !== preview.floor.id) return null;

  const { current, proposed } = pair;
  const party = resolveRunActiveUnits(current, runConfig);
  const leader = resolveActiveLeader(party, current.leaderSlotIndex, gameConfig.leaderPolicy);
  const attr = color ?? leader?.mainAttr ?? party[0]?.mainAttr;
  if (!attr) return null;
  const board = exampleBoard(gameConfig.board, attr, example);
  const enemy = preview.enemyPreset;
  const before = evaluateDeck(current, runConfig, gameConfig, enemy, board);
  const after = evaluateDeck(proposed, runConfig, gameConfig, enemy, board);
  const outgoing = before.slots[slot];
  const incoming = after.slots[slot];
  if (!outgoing || !incoming) return null;
  return {
    before,
    after,
    outgoing,
    incoming,
    attr,
    board,
    enemy,
    floorNumber: preview.floor.floorNumber,
    hp: current.playerHp,
    maxHp: current.maxPlayerHp,
    benchRest: runConfig.benchRestPrecharge,
    counters: compareCounters(
      preview,
      before.slots,
      after.slots,
      gameConfig.brushCleansesEnteredPoison,
    ),
  };
}

export type DeckComparison = NonNullable<ReturnType<typeof compareDecks>>;
export type CompareDeck = (
  unitId: string,
  slot: number,
  example: DeckExample,
  color?: Attribute,
) => DeckComparison | null;
