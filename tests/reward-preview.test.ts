import { expect, it } from 'vitest';
import { growthExample } from '../src/adapters/svelte/deck-comparison';
import { buildNextFloorPreviewData } from '../src/adapters/svelte/formatters';
import { decodeCheckpoint } from '../src/config/campaign-checkpoint';
import { createFloorScoutPreview } from '../src/domain/run/run-reducer';
import { game, playFloor } from '../src/sim/campaign/campaign';
import engine from './fixtures/11f-v0.30.0.json?raw';
import spire from './fixtures/21f-v0.30.0.json?raw';

it('compares just one temper on a public row, independent of the next board', () => {
  const saved = decodeCheckpoint(engine.trim());
  if (saved.kind !== 'ready') throw new Error('Missing 11F');
  const { run } = saved;
  let scout = saved.state;
  while (scout.floorIndex < 13) scout = playFloor(scout, run, 'ENTRY').next;
  const { settled, next } = playFloor(scout, run, 'ENTRY');
  const untouched = structuredClone(settled);
  const preview = createFloorScoutPreview(next, run, game);
  expect([settled.runModifiers.atkBonusRate, next.runModifiers.atkBonusRate]).toEqual([0.5, 0.6]);
  expect(growthExample(settled, run, game, preview)).toBe(
    '물 가로 한 줄 · 순피해 1095→0 (타격 무효)',
  );
  expect(settled).toEqual(untouched);
  expect(growthExample(next, run, game, preview)).toBeNull();
  // The audit's real release with all temper removed is a different comparison.
  expect(playFloor(next, run, 'ENTRY').record.turns[0]).toMatchObject({
    damage: 232,
    withoutTemper: 932,
    voided: true,
    absorbed: false,
  });
});

it('explains a color heal in draft without inventing an attack offer', () => {
  const saved = decodeCheckpoint(spire.trim());
  if (saved.kind !== 'ready') throw new Error('Missing 21F');
  const { run } = saved;
  const { settled, next } = playFloor(saved.state, run, 'PUZZLE');
  const preview = createFloorScoutPreview(next, run, game);
  expect(settled.phase).toBe('DRAFT_REWARD');
  expect(growthExample(settled, run, game, preview)).toBeNull();
  expect(buildNextFloorPreviewData(preview).tags.map((t) => t.label)).toContain(
    '불 흡수 1T · 해당 색은 적 HP 회복',
  );
  expect(playFloor(next, run, 'PUZZLE').record.turns[0]).toMatchObject({
    damage: 4247,
    withoutTemper: 4447,
    enemyHeal: 1928,
    voided: false,
    absorbed: true,
  });
});
