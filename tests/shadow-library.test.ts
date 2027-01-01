import { expect, it } from 'vitest';
import { liveGuard } from '../src/adapters/three25d/galleryMotion';
import { stageForFloor } from '../src/adapters/three25d/zoneTheme';
import { buildFloorSteps, visibleFloorGroups } from '../src/adapters/svelte/view-models';
import { phaseWarning } from '../src/adapters/svelte/formatters';
import { encodeCheckpoint } from '../src/config/campaign-checkpoint';
import { DEFAULT_PLAYER_SETTINGS as settings } from '../src/config/player-settings';
import { campaignThroughFoundry, campaignThroughLibrary } from '../src/config/run-routes';
import { hasCloudAt } from '../src/domain/hazards';
import { buildFloorBattleConfig, reduceRun } from '../src/domain/run/run-reducer';
import { beginRun, game } from '../src/sim/campaign/campaign';
import { chooseDrag } from '../src/sim/campaign/moves';
import { chooseSkill } from '../src/sim/campaign/choices';
import { replay } from './replay-opener';

it('preserves the three ec26102 layouts through 50F and invests once at 55F', () => {
  const published = { easy: 262032493, normal: 3178406498, hard: 4159670292 };
  for (const difficulty of ['easy', 'normal', 'hard'] as const) {
    const { state } = beginRun(difficulty, 4242);
    const run = campaignThroughLibrary(difficulty);
    const prior = campaignThroughFoundry(difficulty);
    const old = encodeCheckpoint(state, { ...settings, difficulty }, prior, 'layout');
    expect(JSON.parse(old).config).toBe(published[difficulty]);
    expect(
      run.floors.slice(0, 50).map((f, i) => (i === 49 ? { ...f, exit: 'checkpoint' } : f)),
    ).toEqual(prior.floors);
    expect(run.floors.filter((f) => f.exit).map((f) => f.floorNumber)).toEqual([60]);
    const library = run.floors.slice(50);
    expect(library.map((f) => f.encounter?.enemies.length)).toEqual([1, 1, 3, 1, 1, 1, 1, 2, 1, 1]);
    expect(library.filter((f) => !f.serviceOffer).map((f) => f.floorNumber)).toEqual([55]);
    expect(library[4]?.reward).toEqual({ kind: 'bonus_choice', zoneGrowth: true });
    expect(library[9]?.reward.kind).toBe('evolve_choice');
    for (const floor of library) {
      expect(stageForFloor(floor)).toMatchObject({ zone: 6, backdrop: 'library' });
      if (difficulty !== 'easy') continue;
      for (const { preset } of floor.encounter?.enemies ?? []) {
        expect(preset).toMatchObject({ initialHazards: [], initialTelegraphs: [], gimmicks: [] });
        expect(preset.phaseTransition?.voidAfterTurn).toBeUndefined();
        expect(preset.phaseTransition?.gimmicksReplace ?? []).toEqual([]);
        if (preset.attackCycle) expect(preset.attackCycle.heavyLeavesOneHp).toBe(true);
      }
    }
  }
});

const { run, state } = beginRun('normal', 4242);
it('retains one full chapter even after clearing a boss, independent of the number of groups', () => {
  const sample = run.floors[0];
  const zone = sample?.zone;
  if (!sample || !zone) throw new Error('Missing display sample');
  const visualOnly = Array.from({ length: 100 }, (_, i) => ({
    ...sample,
    floorNumber: i + 1,
    zone: { ...zone, index: Math.floor(i / 10) + 1 },
  }));
  for (const phase of ['SCOUT', 'EVOLVE_REWARD', 'RUN_VICTORY'] as const) {
    const { count, groups } = visibleFloorGroups(buildFloorSteps(visualOnly, 99, phase), 99);
    expect(count).toBe(10);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.steps).toHaveLength(10);
    expect(groups[0]?.steps.at(-1)).toMatchObject({
      floorNumber: 100,
      isCurrent: phase === 'SCOUT',
      isCleared: phase !== 'SCOUT',
    });
  }
});

// Isolate the four active A branches and the relevant waits of normal ENTRY 4242.
// The full roster, run and real 41F save are replayed in campaign-checkpoint.
function enter(floor: number, q = 0, r = 0) {
  return replay(
    run,
    {
      ...state,
      floorIndex: floor - 1,
      playerHp: floor === 56 ? 102 : 120,
      unitCooldowns: { ...state.unitCooldowns, 'proto-fire-painter': q, 'proto-radiant-guard': r },
      runModifiers: { ...state.runModifiers, atkBonusRate: floor > 55 ? 1.3 : 1.2 },
      evolvedUnits: {
        'proto-fire-painter': 'A',
        'proto-chrono-walker': 'A',
        'proto-abyss-breaker': 'A',
        'proto-radiant-guard': 'A',
      },
    },
    game,
  );
}
const brush = { type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 } as const;
const stroke = [2, 8, 7, 8, 14, 8, 9] as const;

it('makes a visible cross with one more step or two diagonals on 52F, with no cascades', () => {
  for (const path of [stroke, [...stroke, 15], [2, 8, 7, 14, 9, 15]] as const) {
    const b = enter(52, 1);
    b.turnAt(500, 18, 19);
    b.send(brush);
    const cross = path !== stroke;
    const t = b.turnAt(500, path[0], ...path.slice(1));
    expect(b.events.filter((e) => e.type === 'COMBO_RESOLVED')).toHaveLength(2);
    expect(t.lastDamageDealt).toBe(cross ? 3950 : 1054);
    expect(t.board.cells.flat().filter((o) => o.blindTurns)).toHaveLength(cross ? 0 : 2);
    expect(b.events.filter((e) => e.type === 'DARK_CLEANSED_BY_CROSS')).toHaveLength(+cross);
    expect(t.encounter.enemies[0]?.hp).toBe(cross ? 547 : 3443);
  }
});

it('turns the same 55F attack from absorbed to effective by adding hearts', () => {
  for (const extra of [false, true]) {
    const b = enter(55);
    b.send(brush);
    b.release(14, 15, ...(extra ? [16] : []));
    const phase = b.battle.phase;
    if (phase.kind !== 'RESOLVING') throw Error('Expected a match plan');
    expect(phase.plan.absorbedAny).toBe(!extra);
    expect(phase.plan.baseCombos).toBe(extra ? 2 : 1);
    expect(b.settle().lastDamageDealt).toBe(extra ? 2633 : 0);
  }
});

it('keeps 57F cloud cells separate from moving ink and plans without hidden colours or refill RNG', () => {
  const b = enter(57, 0, 3);
  b.send(brush);
  const config = buildFloorBattleConfig(b.scout, run, game);
  const blind = () => b.battle.board.cells.flat().filter((o) => o.blindTurns);
  const left = { row: 1, col: 0 };
  expect(hasCloudAt(b.battle.hazards, left)).toBe(true);
  expect(blind()).toHaveLength(0);
  function checkPlan() {
    const actual = b.battle;
    const masked = {
      ...actual,
      get rngState(): never {
        throw Error('Future refill');
      },
      board: {
        ...actual.board,
        cells: actual.board.cells.map((row, r) =>
          row.map((orb, col) =>
            orb.blindTurns || hasCloudAt(actual.hazards, { row: r, col })
              ? {
                  ...orb,
                  get color(): never {
                    throw Error('Hidden colour');
                  },
                }
              : orb,
          ),
        ),
      },
    };
    for (const profile of ['ONE_SWAP', 'ENTRY', 'PUZZLE', 'TACTICAL'] as const) {
      const move = chooseDrag(masked, config, profile);
      expect(move).toEqual(chooseDrag(actual, config, profile));
      expect(chooseSkill(masked, config, profile, move.foundGoal)).toEqual(
        chooseSkill(actual, config, profile, move.foundGoal),
      );
    }
  }
  checkPlan();
  b.turnAt(500, 0, 1, 0);
  expect(b.battle.hazards.cloudByCell).toEqual({});
  expect(blind()).toHaveLength(2);
  checkPlan();
  const first = b.battle.board.cells[0]?.[4];
  expect(first?.blindTurns).toBe(3);
  b.release(4, 3);
  expect(b.battle.board.cells[0]?.[3]).toMatchObject({ id: first?.id, blindTurns: 3 });
});

it('can spend 18 HP after 56F to bring the same cross online before the 57F attack', () => {
  const b = enter(56, 0, 3);
  b.send(brush);
  b.turnAt(500, 6, 7, 8);
  for (const bonusId of ['recover', 'service']) {
    const serviced = bonusId === 'service';
    const next = reduceRun(b.state, { type: 'PICK_RUN_BONUS', bonusId }, run, game).state;
    expect(next.playerHp).toBe(serviced ? 102 : 120);
    const veil = replay(run, next, game);
    const after = veil.turnAt(500, 27, 21, 22);
    expect(after.skills[0]?.remainingCooldown).toBe(serviced ? 0 : 1);
    veil.send(brush);
    const t = veil.turnAt(500, ...stroke, 15);
    expect(t.player.hp).toBe(serviced ? 102 : 107);
    expect(t.encounter.enemies[0]?.hp).toBe(serviced ? 0 : 6690);
    expect(veil.events.some((e) => e.type === 'DARK_CLEANSED_BY_CROSS')).toBe(serviced);
  }
});

it('changes the surviving 58F attacker by changing only the first target of two identical turns', () => {
  for (const right of [false, true]) {
    const b = enter(58, 1, 1);
    if (right) b.send({ type: 'SELECT_TARGET', enemyId: 'binding-b' });
    const first = b.turnAt(500, 25, 24, 18);
    expect(liveGuard(first.encounter)).toEqual({ from: 'binding-a', to: 'binding-b' });
    b.send(brush);
    const t = b.turnAt(500, 0, 1, 2, 3);
    expect(liveGuard(t.encounter)).toBeNull();
    expect(t.encounter.enemies.map((e) => e.hp)).toEqual(right ? [1863, 0] : [0, 3529]);
    expect(t.player.hp).toBe(right ? 95 : 84);
  }
});

it('preserves a full 60F response between reversal and void, without postponing the heavy', () => {
  const b = enter(60, 0, 3);
  const enemy = b.battle.encounter.enemies[0];
  if (!enemy?.phaseTransition) throw Error('Missing shift');
  expect(phaseWarning(enemy.phaseTransition)).toContain('한 턴 뒤 2250↑ 무효 1T');
  b.send(brush);
  const first = b.turnAt(1000, 14, 13, 12);
  expect(first.encounter.enemies[0]).toMatchObject({
    attr: 'dark',
    hp: 5253,
    gimmicks: [],
    pendingVoid: { threshold: 2250 },
    attackCycle: { stage: 'charge' },
  });
  expect(first.telegraphedHazards).toHaveLength(1);
  const second = b.turnAt(1000, 20, 21, 22, 23);
  expect(second.player.hp).toBe(48);
  expect(second.encounter.enemies[0]).toMatchObject({
    hp: 94,
    gimmicks: [{ kind: 'DAMAGE_VOID', threshold: 2250, remainingTurns: 1 }],
    attackCycle: { stage: 'opening' },
    turnCounter: 3,
  });
  expect(second.telegraphedHazards).toHaveLength(0);
  const third = b.turnAt(1000, 0, 1, 0);
  expect(third.encounter.enemies[0]?.pendingVoid).toBeUndefined();
  expect(third.encounter.enemies[0]?.gimmicks).toEqual([]);
});
