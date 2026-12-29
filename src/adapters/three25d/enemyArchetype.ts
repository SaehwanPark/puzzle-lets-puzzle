import type { EnemyState } from '../../domain/types';
import type { EnemyArchetypeKey } from './constants';

const HAZARD_PRESET_IDS: ReadonlySet<string> = new Set([
  'lock_dark',
  'cloud_poison',
  'tape_wire',
  'combo_hazards',
]);

/**
 * Renderer-side mapping from existing EnemyState (without modifying provisional.ts)
 * to the 3 Slice 4c 3D enemy archetypes representing the 5-floor mini tower.
 */
export function resolveEnemyArchetype(enemy: EnemyState): EnemyArchetypeKey {
  if (
    enemy.presetId === 'absorb_resolve' ||
    enemy.name.includes('거상') ||
    enemy.name.includes('보스')
  ) {
    return 'enemy_boss_colossus';
  }
  if (
    HAZARD_PRESET_IDS.has(enemy.presetId) ||
    enemy.name.includes('관제탑') ||
    enemy.name.includes('독무') ||
    enemy.name.includes('고압') ||
    enemy.name.includes('봉인')
  ) {
    return 'enemy_gear_hazard';
  }
  return 'enemy_golem_stone';
}
