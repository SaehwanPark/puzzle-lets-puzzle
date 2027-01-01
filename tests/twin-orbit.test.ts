import { expect, it } from 'vitest';
import {
  buildNextFloorPreviewData,
  buildUpcomingBossSummary,
} from '../src/adapters/svelte/formatters';
import { guardRows, twinForecast } from '../src/adapters/svelte/twin-intent';
import { liveGuard } from '../src/adapters/three25d/galleryMotion';
import { stageForFloor } from '../src/adapters/three25d/zoneTheme';
import { decodeCheckpoint, encodeCheckpoint } from '../src/config/campaign-checkpoint';
import { DEFAULT_PLAYER_SETTINGS as settings } from '../src/config/player-settings';
import { campaignThroughLibrary, campaignThroughOrbit } from '../src/config/run-routes';
import {
  createFloorScoutPreview,
  getUpcomingBossPreview,
  reduceRun,
} from '../src/domain/run/run-reducer';
import { beginRun, game } from '../src/sim/campaign/campaign';
import library51 from './fixtures/51f-v0.27.0.json?raw';
import { replay } from './replay-opener';

it('P9b keeps all three 1e8620a routes through 60F and offers growth only on 65F', () => {
  const published = { easy: 4045596991, normal: 4122997048, hard: 2416685124 };
  for (const difficulty of ['easy', 'normal', 'hard'] as const) {
    const { state } = beginRun(difficulty, 4242);
    const run = campaignThroughOrbit(difficulty);
    const prior = campaignThroughLibrary(difficulty);
    const old = encodeCheckpoint(state, { ...settings, difficulty }, prior, 'layout');
    expect(JSON.parse(old).config).toBe(published[difficulty]);
    expect(
      run.floors.slice(0, 60).map((f, i) => (i === 59 ? { ...f, exit: 'checkpoint' } : f)),
    ).toEqual(prior.floors);
    expect(run.floors.filter((f) => f.exit).map((f) => f.floorNumber)).toEqual([70]);
    const chapter = run.floors.slice(60);
    expect(chapter.map((f) => f.encounter?.enemies.length)).toEqual([1, 2, 3, 1, 2, 1, 3, 1, 2, 2]);
    expect(chapter.filter((f) => !f.serviceOffer).map((f) => f.floorNumber)).toEqual([65]);
    expect(chapter[4]?.reward).toEqual({ kind: 'bonus_choice', zoneGrowth: true });
    expect(chapter[9]?.reward.kind).toBe('evolve_choice');
    for (const floor of chapter) {
      expect(stageForFloor(floor)).toMatchObject({ zone: 7, backdrop: 'orbit' });
      if (difficulty !== 'easy') continue;
      for (const { preset } of floor.encounter?.enemies ?? []) {
        expect(preset).toMatchObject({ initialHazards: [], initialTelegraphs: [], gimmicks: [] });
        if (preset.attackCycle) expect(preset.attackCycle.heavyLeavesOneHp).toBe(true);
      }
    }
  }
});

// Isolate decisions on the 4242 boards with the released roster and the
// seven A evolutions carried into 61F. campaign-checkpoint covers the real route.
const saved = decodeCheckpoint(library51);
if (saved.kind !== 'ready') throw Error('Missing 51F save');
const state = saved.state;
const { run } = beginRun('normal', state.runSeed);
const brush = { type: 'TRIGGER_SKILL_SLOT', slotIndex: 0 } as const;
function enter(floor: number) {
  return replay(
    run,
    {
      ...state,
      floorIndex: floor - 1,
      playerHp: floor === 66 || floor === 68 ? 95 : 120,
      unitCooldowns: {
        ...state.unitCooldowns,
        'proto-fire-painter': floor === 65 ? 1 : 0,
        'proto-radiant-guard': 0,
      },
      runModifiers: { ...state.runModifiers, atkBonusRate: floor === 65 ? 1.3 : 1.4 },
      evolvedUnits: { ...state.evolvedUnits, 'proto-gale-cutter': 'A' },
    },
    game,
  );
}

it('P9b shows both relay owners, ticks each guard once and cancels only the fallen charge', () => {
  const b = enter(65);
  const initial = b.battle.encounter;
  expect(initial.enemies.map((e) => liveGuard(initial, e))).toEqual([
    { from: 'coupling-a', to: 'coupling-b' },
    { from: 'coupling-b', to: 'coupling-a' },
  ]);
  const t = b.turnAt(1000, 14, 8);
  expect(guardRows(t.encounter).map((r) => [r.guard.defenseBonus, r.guard.remainingTurns])).toEqual(
    [
      [210, 1],
      [140, 1],
    ],
  );
  expect(twinForecast(t.encounter, game, t).map((r) => [r.turn, r.raw, r.hpAfter])).toEqual([
    [2, 28, 76],
    [3, 55, 21],
  ]);
  b.send(brush);
  b.release(4, 10, 16);
  const { phase, encounter } = b.battle;
  if (phase.kind !== 'RESOLVING') throw Error('Missing plan');
  expect(guardRows(encounter, phase).map((r) => r.releasing)).toEqual([true, true]);
  expect(phase.plan.packets.map((p) => p.guardedBy?.ownerId)).toEqual([
    'coupling-b',
    'coupling-b',
    undefined,
    undefined,
  ]);
  expect(twinForecast(encounter, game, b.battle)).toMatchObject([{ turn: 3, raw: 55 }]);
  const after = b.settle();
  expect(after.player.hp).toBe(104);
  expect(after.encounter.enemies.map((e) => e.hp)).toEqual([0, 5502]);
  expect(guardRows(after.encounter)).toEqual([]);
  const wait = enter(65);
  wait.turn(0, 1);
  const expired = wait.turn(1, 0);
  expect(expired.player.hp).toBe(76);
  expect(guardRows(expired.encounter)).toEqual([]);
  expect(expired.encounter.enemies.map((e) => e.attackCycle?.stage)).toEqual(['opening', 'charge']);
});

it('P9b trades 7 HP on 66F for Q on the second shot, keeping the unrelated guard until its own target falls', () => {
  const a = enter(66);
  a.send(brush);
  a.turnAt(1000, 5, 4, 3, 2);
  for (const bonusId of ['recover', 'service']) {
    const service = bonusId === 'service';
    const scout = reduceRun(a.state, { type: 'PICK_RUN_BONUS', bonusId }, run, game).state;
    expect(scout.playerHp).toBe(service ? 113 : 120);
    const { tags } = buildNextFloorPreviewData(createFloorScoutPreview(scout, run, game));
    expect(tags.map((t) => t.label)).toEqual(
      expect.arrayContaining([
        expect.stringContaining('공급정 룰렛'),
        expect.stringContaining('파쇄정 2턴째 23'),
      ]),
    );
    const b = replay(run, scout, game);
    b.release(21, 27);
    expect(guardRows(b.battle.encounter, b.battle.phase)).toMatchObject([{ releasing: false }]);
    const t = b.settle();
    expect(t.hazards.rouletteByCell).toEqual({});
    expect(t.skills[0]?.remainingCooldown).toBe(service ? 0 : 1);
    b.send({ type: 'SELECT_TARGET', enemyId: 'transfer-c' });
    b.send(brush);
    const next = b.turnAt(1000, 13, 19);
    expect(next.encounter.enemies[2]?.hp).toBe(service ? 0 : 3980);
    expect(next.player.hp).toBe(service ? 113 : 97);
    if (service) {
      const right = replay(run, scout, game);
      right.send({ type: 'SELECT_TARGET', enemyId: 'transfer-c' });
      const alt = right.turnAt(1000, 21, 27);
      expect(alt.board).toEqual(t.board);
      expect(alt.hazards.rouletteByCell['1,4']).toMatchObject({ intervalMs: 1200 });
      expect(alt.player.hp).toBe(109);
      expect(guardRows(alt.encounter)).toEqual([]);
    }
  }
});

it('P9b separates the wire crossing from the wheel and lets a visible timed colour complete a match', () => {
  const from = { row: 1, col: 1 },
    at = { row: 1, col: 2 };
  for (const hover of [false, true]) {
    const b = enter(68);
    b.send({ type: 'GRAB_OR_RELEASE', at: from });
    if (hover) b.send({ type: 'MOVE_CURSOR', at, diagonalLock: false, phaseHover: true });
    b.send({ type: 'MOVE_CURSOR', at, diagonalLock: false, phaseHover: false });
    b.send({ type: 'TICK', dtMs: 500 });
    expect(b.battle.phase).toMatchObject({ kind: 'MOVING', remainingMs: hover ? 14500 : 13000 });
    b.send({ type: 'GRAB_OR_RELEASE', at });
    const t = b.settle();
    expect(t.hazards.wireByEdge).toEqual({});
    expect(t.hazards.rouletteByCell).toMatchObject({
      '1,4': { intervalMs: 1200, remainingTurns: 1 },
    });
    expect(t.board.cells[1]?.[4]?.color).toBe('dark');
  }
  for (const ms of [500, 2500]) {
    const b = enter(68);
    b.turnAt(500, 7, 8);
    const t = b.turnAt(ms, 4, 10);
    expect(t.hazards.rouletteByCell).toEqual({});
    expect(t.lastDamageDealt).toBe(ms === 500 ? 0 : 1479);
    expect(t.player.hp).toBe(ms === 500 ? 81 : 106);
    const clusters = b.events.filter((e) => e.type === 'COMBO_RESOLVED');
    expect(clusters.map((e) => e.cluster.color)).toEqual(
      ms === 500 ? [] : ['light', 'heal', 'heal'],
    );
  }
});

function crossing(outerFirst = false) {
  const b = enter(70);
  if (outerFirst) b.send({ type: 'SELECT_TARGET', enemyId: 'conjunction-b' });
  b.turnAt(1000, 21, 27);
  b.send(brush);
  b.turnAt(1000, 4, 10, 16, 22);
  b.turnAt(1000, 3, 9, 15);
  return b;
}

it('P9b changing only the first target prevents the outer heavy with the same board and skill', () => {
  const preview = getUpcomingBossPreview(68, run, game);
  if (!preview) throw Error('No final boss preview');
  expect(buildUpcomingBossSummary(preview).chips.map((c) => c.label)).toEqual(
    expect.arrayContaining([
      expect.stringContaining('내궤 수호기 2턴째 강타 26'),
      expect.stringContaining('외궤 관통기 3턴째 강타 74'),
      expect.stringContaining('외궤 관통기 근성'),
    ]),
  );
  const a = crossing();
  const b = crossing(true);
  expect(a.battle.board).toEqual(b.battle.board);
  for (const [fight, hp, actors, left] of [
    [a, 2, [0, 9300], 3],
    [b, 76, [2985, 0], 2],
  ] as const) {
    const t = fight.battle;
    expect(t.player.hp).toBe(hp);
    expect(t.encounter.enemies.map((e) => e.hp)).toEqual(actors);
    expect(t.encounter.enemies.find((e) => e.hp)).toMatchObject({
      attackCycle: { stage: 'opening' },
      turnCounter: left,
    });
  }
  b.send({ type: 'TRIGGER_SKILL_SLOT', slotIndex: 3 });
  expect(b.turnAt(1000, 16, 17).player.hp).toBe(94);
  expect(b.state.phase).toBe('EVOLVE_REWARD');
});

it('P9b rewards stopping at the straight four in the opening, with no drop luck', () => {
  for (const [end, damage] of [
    [3, 4596],
    [4, 8616],
    [5, 6894],
  ] as const) {
    const b = crossing();
    b.send(brush);
    const prior = b.events.length;
    const t = b.turnAt(1000, 0, ...[1, 2, 3, 4, 5].slice(0, end));
    const matches = b.events.slice(prior).filter((e) => e.type === 'COMBO_RESOLVED');
    expect(matches).toHaveLength(1);
    expect(matches[0]?.cluster.cells).toHaveLength(end);
    expect(t.lastDamageDealt).toBe(damage);
    expect(t.player.hp).toBe(2);
    expect(t.encounter.enemies[1]?.turnCounter).toBe(2);
  }
});
