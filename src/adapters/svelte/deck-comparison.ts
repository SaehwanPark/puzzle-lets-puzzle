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
  resolveRunActiveUnits,
  resolveRunBenchUnits,
  RUN_PARTY_PRESET_ID,
} from '../../domain/run/run-reducer';
import type { FloorScoutPreview, RunConfig, RunState } from '../../domain/run/run-types';
import { chargeBrushSubs } from '../../domain/turn';
import type { Attribute, Board, EncounterState, EnemyState, GameConfig } from '../../domain/types';
import { projectDeckChoice, type DeckChoice } from './deck-choices';
import { compareCounters } from './deck-counters';
import { exampleBoard, type DeckExample } from './deck-examples';

type PublicEnemy = Pick<
  EnemyState,
  'id' | 'hp' | 'name' | 'attr' | 'defense' | 'maxHp' | 'gimmicks' | 'allyGuard'
>;

/** Run projection includes evolutions, key assignment and the run's attack bonus exactly once. */
function evaluateDeck(
  state: RunState,
  runConfig: RunConfig,
  gameConfig: GameConfig,
  encounter: EncounterState<PublicEnemy>,
  board: Board,
  focusId: string,
  label: string,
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
      encounter,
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
  }));
  const active = slots.find((slot) => slot.unit.id === focusId);
  const unit = active?.unit ?? resolveRunBenchUnits(state, runConfig).find((u) => u.id === focusId);
  if (!unit) return null;
  const enemy = encounter.enemies.find((e) => e.id === encounter.targetId);
  if (!enemy) return null;
  const focus = {
    unit,
    benched: !active,
    relation: getAttributeRelation(unit.mainAttr, enemy.attr),
    ...runSkillStatus(state, runConfig.benchRestPrecharge, unit.id),
  };
  return {
    label,
    focus,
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
  choice: DeckChoice,
  example: DeckExample,
  color?: Attribute,
) {
  if (!preview) return null;
  const pair = projectDeckChoice(state, runConfig, gameConfig, choice);
  if (!pair?.leftId || !pair.rightId) return null;
  const { current, proposed } = pair;
  if (
    current.floorIndex !== proposed.floorIndex ||
    runConfig.floors[current.floorIndex]?.id !== preview.floor.id
  ) {
    return null;
  }

  const party = resolveRunActiveUnits(state, runConfig);
  const leader = resolveActiveLeader(party, state.leaderSlotIndex, gameConfig.leaderPolicy);
  const attr = color ?? leader?.mainAttr ?? party[0]?.mainAttr;
  if (!attr) return null;
  const board = exampleBoard(gameConfig.board, attr, example);
  const enemies = preview.encounter.enemies.map(
    ({ id, name, attr, hp, maxHp, defense, gimmicks, allyGuard }) => ({
      id,
      name,
      attr,
      hp,
      maxHp,
      defense,
      gimmicks,
      ...(allyGuard ? { allyGuard } : {}),
    }),
  );
  const encounter = { ...preview.encounter, enemies };
  const enemy = enemies.find((e) => e.id === encounter.targetId);
  if (!enemy) return null;
  const evolution = choice.kind === 'evolution';
  const leftLabel = evolution ? 'A 진화' : '현재';
  const rightLabel = evolution ? 'B 진화' : choice.kind === 'leader' ? '왕관 이동 후' : '교체 가정';
  const before = evaluateDeck(
    current,
    runConfig,
    gameConfig,
    encounter,
    board,
    pair.leftId,
    leftLabel,
  );
  const after = evaluateDeck(
    proposed,
    runConfig,
    gameConfig,
    encounter,
    board,
    pair.rightId,
    rightLabel,
  );
  if (!before || !after) return null;

  // Reward bars disclose the next enemy and initial hazards. Telegraphs appear in scout.
  const visible = state.phase === 'SCOUT' ? preview : { ...preview, telegraphedHazards: [] };
  const counters = compareCounters(
    visible,
    before.slots,
    after.slots,
    gameConfig.brushCleansesEnteredPoison,
  );
  return {
    before,
    after,
    kind: choice.kind,
    inReward: state.phase !== 'SCOUT',
    party,
    attr,
    board,
    enemy,
    enemies,
    telegraphs: visible.telegraphedHazards,
    floorNumber: preview.floor.floorNumber,
    hp: current.playerHp,
    maxHp: current.maxPlayerHp,
    attackBonus: current.runModifiers.atkBonusRate,
    benchRest: runConfig.benchRestPrecharge,
    focusWeight: gameConfig.formationFocusWeight,
    twoWayPierce: gameConfig.twoWayDefensePierceRate,
    original: evolution ? state.roster.find((unit) => unit.id === choice.unitId) : undefined,
    counters: counters.map((tool) => ({
      ...tool,
      status: evolution ? branchStatus[tool.status] : tool.status,
    })),
  };
}

const branchStatus = { 확보: 'B만', 상실: 'A만', 유지: '양쪽', 공백: '양쪽 공백' };

export type DeckComparison = NonNullable<ReturnType<typeof compareDecks>>;
export type CompareDeck = (
  choice: DeckChoice,
  example: DeckExample,
  color?: Attribute,
) => DeckComparison | null;
