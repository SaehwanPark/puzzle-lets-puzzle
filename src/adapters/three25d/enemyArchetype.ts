import type { EnemyState } from '../../domain/types';
import { type EnemyArchetypeKey, FLOOR_ENEMY_MODEL_MAP } from './constants';

const HAZARD_PRESET_IDS: ReadonlySet<string> = new Set([
  'lock_dark',
  'cloud_poison',
  'tape_wire',
  'combo_hazards',
]);

/**
 * Resolves the 3D enemy GLB archetype from explicit floor mapping first (1-15F),
 * then falls back to preset/name heuristics for sandbox encounters.
 */
export function resolveEnemyArchetype(
  enemy: EnemyState,
  floorNumber?: number | null,
): EnemyArchetypeKey {
  // Trial slots reuse existing models beside the ordinary 1F stone keeper.
  if (enemy.id === 'bulwark') return 'enemy_boss_colossus';
  if (enemy.id === 'pendulum') return 'enemy_z2_boss_astrolabe';
  if (enemy.id === 'tide') return 'enemy_z2_phase_prism';
  if (enemy.id === 'ember') return 'enemy_gear_hazard';
  if (floorNumber !== undefined && floorNumber !== null) {
    const mapped = FLOOR_ENEMY_MODEL_MAP[floorNumber];
    if (mapped) return mapped;
  }
  if (enemy.name.includes('천칭 최종체')) {
    return 'enemy_z3_boss_monolith';
  }
  if (enemy.name.includes('순환 심판체') || enemy.name.includes('굴절 중계체')) {
    return 'enemy_z3_prism_arbiter';
  }
  if (enemy.name.includes('암막 포식체') || enemy.name.includes('경계 차단기')) {
    return 'enemy_z3_veil_sentinel';
  }
  if (enemy.name.includes('과부하 거상')) {
    return 'enemy_z2_boss_astrolabe';
  }
  if (enemy.name.includes('위상 봉인체') || enemy.name.includes('절연 과부하체')) {
    return 'enemy_z2_phase_prism';
  }
  if (enemy.name.includes('장갑 중추체') || enemy.name.includes('회로 중계체')) {
    return 'enemy_z2_circuit_warden';
  }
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
