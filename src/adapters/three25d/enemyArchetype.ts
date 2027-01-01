import type { EnemyFigure, EnemyState } from '../../domain/types';
import { type EnemyArchetypeKey, FLOOR_ENEMY_MODEL_MAP } from './constants';

const HAZARD_PRESET_IDS: ReadonlySet<string> = new Set([
  'lock_dark',
  'cloud_poison',
  'tape_wire',
  'combo_hazards',
]);

export const figureModels: Readonly<Record<EnemyFigure, EnemyArchetypeKey>> = {
  keystone: 'enemy_golem_stone',
  patrol: 'enemy_gallery_patrol',
  rotor: 'enemy_engine_rotor',
  courier: 'enemy_spire_courier',
  balance: 'enemy_spire_balance',
  skimmer: 'enemy_waterway_skimmer',
  sluice: 'enemy_waterway_sluice',
  ladle: 'enemy_foundry_ladle',
  mantle: 'enemy_foundry_mantle',
  crucible: 'enemy_foundry_crucible',
  folio: 'enemy_library_folio',
  indexer: 'enemy_library_indexer',
  skiff: 'enemy_orbit_skiff',
  yoke: 'enemy_orbit_yoke',
  lance: 'enemy_orbit_lance',
  wing: 'enemy_alignment_wing',
  needle: 'enemy_alignment_needle',
  axis: 'enemy_alignment_axis',
  reed: 'enemy_wave_reed',
  resonator: 'enemy_wave_resonator',
  crest: 'enemy_wave_crest',
  pinion: 'enemy_origin_pinion',
  plumb: 'enemy_origin_plumb',
  portal: 'enemy_origin_portal',
  zenith: 'enemy_origin_zenith',
  gate: 'enemy_bulwark',
  pendulum: 'enemy_pendulum',
  gear: 'enemy_gear_hazard',
  prism: 'enemy_z2_phase_prism',
};

/** Authored spawns take precedence over the legacy 15F map and sandbox presets. */
export function resolveEnemyArchetype(
  enemy: EnemyState,
  floorNumber?: number | null,
): EnemyArchetypeKey {
  if (enemy.figure) return figureModels[enemy.figure];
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
