import type { EnemyPresetConfig } from '../domain/types';

export const PROVISIONAL_CORE_ENEMY_PRESETS: readonly EnemyPresetConfig[] = [
  {
    id: 'basic',
    label: '기본',
    name: '석재 파수기 (목)',
    attr: 'wood',
    maxHp: 12000, // [PROVISIONAL] Slice 2e: 1800 → 12000 (1턴 킬 방지, 3~5턴 전투 기준)
    defense: 20,
    attackIntervalTurns: 2,
    attackDamage: 18,
    gimmicks: [],
  },
  {
    id: 'combo_absorb',
    label: '콤보 흡수',
    name: '공명 파수기 (빛)',
    attr: 'light',
    maxHp: 12000, // [PROVISIONAL] Slice 2e: 2200 → 12000
    defense: 30,
    attackIntervalTurns: 2,
    attackDamage: 20,
    gimmicks: [{ kind: 'COMBO_ABSORB', threshold: 4, remainingTurns: 3 }],
  },
  {
    id: 'damage_void',
    label: '대미지 무효',
    name: '중장갑 골렘 (암)',
    attr: 'dark',
    maxHp: 8000, // [PROVISIONAL] Slice 2e: 2600 → 8000
    defense: 40,
    attackIntervalTurns: 2,
    attackDamage: 22,
    gimmicks: [{ kind: 'DAMAGE_VOID', threshold: 450, remainingTurns: 3 }],
  },
  {
    id: 'absorb_resolve',
    label: '속성 흡수+근성',
    name: '심연 거상 (물)',
    attr: 'water',
    maxHp: 12000, // [PROVISIONAL] Slice 2e: 2400 → 12000
    defense: 30,
    attackIntervalTurns: 2,
    attackDamage: 20,
    gimmicks: [
      { kind: 'ATTRIBUTE_ABSORB', attr: 'fire', remainingTurns: 2 },
      { kind: 'RESOLVE', minHpRatio: 0.5 },
    ],
  },
];
