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
  resolveRunBenchUnits,
  RUN_PARTY_PRESET_ID,
} from '../../domain/run/run-reducer';
import type { FloorScoutPreview, RunConfig, RunState } from '../../domain/run/run-types';
import { chargeBrushSubs } from '../../domain/turn';
import type { Attribute, Board, EncounterState, EnemyState, GameConfig } from '../../domain/types';
import { projectDeckChoice, type DeckChoice } from './deck-choices';
import { compareCounters } from './deck-counters';
import { ATTR_LABEL } from './formatters';
import { exampleBoard, type DeckExample } from './deck-examples';
import { activationCondition, leaderExamples } from './leader-examples';

type PublicEnemy = Pick<
  EnemyState,
  'id' | 'hp' | 'name' | 'attr' | 'defense' | 'maxHp' | 'gimmicks' | 'allyGuard'
>;

function examplePlan(
  state: RunState,
  config: GameConfig,
  encounter: EncounterState<PublicEnemy>,
  board: Board,
) {
  const { leaderSlotIndex } = state;
  const partyPresetId = RUN_PARTY_PRESET_ID;
  const player = { hp: state.playerHp, maxHp: state.maxPlayerHp };
  return computeResolutionPlan(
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
}

/** Prefer a row demonstrating a new void, otherwise show a single leader-color match. */
export function growthExample(
  state: RunState,
  run: RunConfig,
  game: GameConfig,
  preview: FloorScoutPreview | null,
) {
  if (state.phase !== 'BONUS_REWARD' || !preview) return null;
  const boost = state.pendingBonusOptions.find((o) => o.effect.kind === 'RUN_ATK_BOOST');
  if (!boost) return null;
  const after = reduceRun(state, { type: 'PICK_RUN_BONUS', bonusId: boost.id }, run, game).state;
  if (after.phase !== 'SCOUT' || run.floors[after.floorIndex]?.id !== preview.floor.id) return null;
  const before = { ...after, runModifiers: state.runModifiers };
  const a = buildFloorBattleConfig(before, run, game);
  const b = buildFloorBattleConfig(after, run, game);
  const { encounter } = preview;
  const compare = (attr: Attribute, shape: 'single' | 'row') => {
    const board = exampleBoard(game.board, attr, shape);
    const left = examplePlan(before, a, encounter, board);
    const right = examplePlan(after, b, encounter, board);
    const reason = [right.voidedAny && '타격 무효', right.absorbedAny && '흡수']
      .filter(Boolean)
      .join('·');
    const label = ATTR_LABEL[attr] + (shape === 'row' ? ' 가로 한 줄' : ' 3개');
    const damage = `순피해 ${left.totalNetDamage}→${right.totalNetDamage}`;
    return {
      text: `${label} · ${damage}${reason ? ' (' + reason + ')' : ''}`,
      loss: right.voidedAny && left.totalNetDamage > right.totalNetDamage,
    };
  };
  if (encounter.enemies.some((e) => e.gimmicks.some((g) => g.kind === 'DAMAGE_VOID'))) {
    for (const color of new Set(a.party.map((u) => u.mainAttr))) {
      const row = compare(color, 'row');
      if (row.loss) return row.text;
    }
  }
  const leader = a.party[state.leaderSlotIndex] ?? a.party[0];
  return leader ? compare(leader.mainAttr, 'single').text : null;
}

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
  const plan = examplePlan(state, config, encounter, board);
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
  const examples = leaderExamples(config, leader, player.hp / player.maxHp);
  const activation = (example: typeof examples.minimum) => {
    if (!example) return null;
    const result = examplePlan(state, config, encounter, example.board);
    const rawDamage =
      result.countupSteps
        .at(-1)
        ?.units.reduce((sum, unit) => sum + unit.mainDamage + unit.subDamage, 0) ?? 0;
    const chargedSkills = chargeBrushSubs({ skills, partyPresetId }, result, config);
    return {
      board: example.board,
      condition: activationCondition(leader, result.clusters, config, player.hp / player.maxHp),
      orbs: example.orbs,
      plan: result,
      rawDamage,
      healed: Math.min(result.totalHeal, player.maxHp - player.hp),
      charged: skills.flatMap((slot, index) => {
        const cooldown = chargedSkills[index]?.remainingCooldown ?? slot.remainingCooldown;
        return cooldown < slot.remainingCooldown
          ? [{ name: slot.unit.name, before: slot.remainingCooldown, after: cooldown }]
          : [];
      }),
    };
  };
  const activations = { minimum: activation(examples.minimum), full: activation(examples.full) };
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
    activations,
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
  // For evolution use the same projected next floor/slot/HP, but remove only the newly chosen branch.
  const baseline = evolution
    ? evaluateDeck(
        { ...current, evolvedUnits: state.evolvedUnits },
        runConfig,
        gameConfig,
        encounter,
        board,
        pair.leftId,
        '진화 전',
      )
    : null;

  // Reward bars disclose the next enemy and initial hazards. Telegraphs appear in scout.
  const visible = state.phase === 'SCOUT' ? preview : { ...preview, telegraphedHazards: [] };
  const counters = compareCounters(
    visible,
    before.slots,
    after.slots,
    gameConfig.brushCleansesEnteredPoison,
    state.phase === 'SCOUT',
  );
  return {
    before,
    after,
    baseline,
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
