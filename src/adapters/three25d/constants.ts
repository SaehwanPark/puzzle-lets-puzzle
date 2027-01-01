import type { Attribute, OrbColor, ShapeTag } from '../../domain/types';

export const LEFT_SPLIT_RATIO = 0.44;

/**
 * Slice 7a sleek cool-obsidian board palette & refined platinum/ice-cyan accent.
 * Board tiles (#1b212d / #212836) sit distinctly above app backdrop (#0b0d12) with low checker contrast.
 */
export const BOARD_PALETTE = {
  deepest: 0x1b212d,
  darkSlate: 0x212836,
  midSlate: 0x262d3b,
  lightSlate: 0x3e4759,
  cyanGlow: 0x6bb8c9,
  cyanGlowCss: '#6bb8c9',
  cyanFlash: 0xdce3ee,
  inkOutline: 0x090b10,
} as const;

export interface OrbHexPalette {
  readonly base: number;
  readonly light: number;
  readonly dark: number;
  readonly css: string;
  readonly lightCss: string;
  readonly label: string;
}

export const ORB_HEX: Readonly<Record<OrbColor, OrbHexPalette>> = {
  fire: {
    base: 0xd44740,
    light: 0xe89a8c,
    dark: 0x7c2220,
    css: '#d44740',
    lightCss: '#e89a8c',
    label: '불',
  },
  water: {
    base: 0x3f8cc7,
    light: 0x99c6e8,
    dark: 0x193f66,
    css: '#3f8cc7',
    lightCss: '#99c6e8',
    label: '물',
  },
  wood: {
    base: 0x3ca670,
    light: 0x8ad1ab,
    dark: 0x174f32,
    css: '#3ca670',
    lightCss: '#8ad1ab',
    label: '목',
  },
  light: {
    base: 0xd8be6e,
    light: 0xf2e4ad,
    dark: 0x78632d,
    css: '#d8be6e',
    lightCss: '#f2e4ad',
    label: '빛',
  },
  dark: {
    base: 0x8b5ec4,
    light: 0xc5abe6,
    dark: 0x3c2261,
    css: '#8b5ec4',
    lightCss: '#c5abe6',
    label: '암',
  },
  heal: {
    base: 0xd06a89,
    light: 0xe8adbf,
    dark: 0x6b293f,
    css: '#d06a89',
    lightCss: '#e8adbf',
    label: '회복',
  },
};

export const ATTR_HEX: Readonly<Record<Attribute, number>> = {
  fire: ORB_HEX.fire.base,
  water: ORB_HEX.water.base,
  wood: ORB_HEX.wood.base,
  light: ORB_HEX.light.base,
  dark: ORB_HEX.dark.base,
};

export const SHAPE_LABELS: Readonly<
  Record<ShapeTag, { readonly text: string; readonly color: string }>
> = {
  two_way: { text: '2Way', color: '#d8be6e' },
  row: { text: '횡강', color: '#d48a54' },
  l_shape: { text: 'L 방어막', color: '#6bb8c9' },
  cross: { text: '십자 ×2.5', color: '#a58cd1' },
  square_3x3: { text: '3×3 관통', color: '#bfa36f' },
  vertical_heal: { text: '세로 추가타', color: '#d06a89' },
};

export type EnemyArchetypeKey =
  | 'enemy_golem_stone'
  | 'enemy_gallery_patrol'
  | 'enemy_engine_rotor'
  | 'enemy_spire_courier'
  | 'enemy_spire_balance'
  | 'enemy_waterway_skimmer'
  | 'enemy_waterway_sluice'
  | 'enemy_foundry_ladle'
  | 'enemy_foundry_mantle'
  | 'enemy_foundry_crucible'
  | 'enemy_library_folio'
  | 'enemy_library_indexer'
  | 'enemy_orbit_skiff'
  | 'enemy_orbit_yoke'
  | 'enemy_orbit_lance'
  | 'enemy_alignment_wing'
  | 'enemy_alignment_needle'
  | 'enemy_alignment_axis'
  | 'enemy_wave_reed'
  | 'enemy_wave_resonator'
  | 'enemy_wave_crest'
  | 'enemy_origin_pinion'
  | 'enemy_origin_plumb'
  | 'enemy_origin_portal'
  | 'enemy_origin_zenith'
  | 'enemy_pendulum'
  | 'enemy_bulwark'
  | 'enemy_gear_hazard'
  | 'enemy_boss_colossus'
  | 'enemy_z2_phase_prism'
  | 'enemy_z2_circuit_warden'
  | 'enemy_z2_boss_astrolabe'
  | 'enemy_z3_prism_arbiter'
  | 'enemy_z3_veil_sentinel'
  | 'enemy_z3_boss_monolith';

export type AssetKey =
  | 'gem_fire'
  | 'gem_water'
  | 'gem_wood'
  | 'gem_light'
  | 'gem_dark'
  | 'gem_heal'
  | 'board_frame'
  | 'board_frame_z2'
  | 'board_frame_z3'
  | 'enemy_pedestal'
  | 'enemy_pedestal_z2'
  | 'enemy_pedestal_z3'
  | EnemyArchetypeKey
  | 'hazard_lock_intact'
  | 'hazard_lock_cracked'
  | 'hazard_wire_post'
  | 'hazard_tape'
  | 'hazard_cloud'
  | 'hazard_poison';

export const ENEMY_ARCHETYPE_KEYS: readonly EnemyArchetypeKey[] = [
  'enemy_golem_stone',
  'enemy_gallery_patrol',
  'enemy_engine_rotor',
  'enemy_spire_courier',
  'enemy_spire_balance',
  'enemy_waterway_skimmer',
  'enemy_waterway_sluice',
  'enemy_foundry_ladle',
  'enemy_foundry_mantle',
  'enemy_foundry_crucible',
  'enemy_library_folio',
  'enemy_library_indexer',
  'enemy_orbit_skiff',
  'enemy_orbit_yoke',
  'enemy_orbit_lance',
  'enemy_alignment_wing',
  'enemy_alignment_needle',
  'enemy_alignment_axis',
  'enemy_wave_reed',
  'enemy_wave_resonator',
  'enemy_wave_crest',
  'enemy_origin_pinion',
  'enemy_origin_plumb',
  'enemy_origin_portal',
  'enemy_origin_zenith',
  'enemy_pendulum',
  'enemy_bulwark',
  'enemy_gear_hazard',
  'enemy_boss_colossus',
  'enemy_z2_phase_prism',
  'enemy_z2_circuit_warden',
  'enemy_z2_boss_astrolabe',
  'enemy_z3_prism_arbiter',
  'enemy_z3_veil_sentinel',
  'enemy_z3_boss_monolith',
];

/**
 * Explicit floor-number -> 3D enemy GLB mapping (1-15F).
 * Zone 1 (1-5F), Zone 2 (6-10F), and Zone 3 (11-15F) each use dedicated high-poly models.
 */
export const FLOOR_ENEMY_MODEL_MAP: Readonly<Record<number, EnemyArchetypeKey>> = {
  1: 'enemy_golem_stone',
  2: 'enemy_gear_hazard',
  3: 'enemy_gear_hazard',
  4: 'enemy_gear_hazard',
  5: 'enemy_boss_colossus',
  6: 'enemy_z2_phase_prism',
  7: 'enemy_z2_circuit_warden',
  8: 'enemy_z2_circuit_warden',
  9: 'enemy_z2_phase_prism',
  10: 'enemy_z2_boss_astrolabe',
  11: 'enemy_z3_prism_arbiter',
  12: 'enemy_z3_veil_sentinel',
  13: 'enemy_z3_veil_sentinel',
  14: 'enemy_z3_prism_arbiter',
  15: 'enemy_z3_boss_monolith',
};

export const MODEL_PATHS: Readonly<Record<AssetKey, string>> = {
  gem_fire: '/assets/models/gem_fire.glb',
  gem_water: '/assets/models/gem_water.glb',
  gem_wood: '/assets/models/gem_wood.glb',
  gem_light: '/assets/models/gem_light.glb',
  gem_dark: '/assets/models/gem_dark.glb',
  gem_heal: '/assets/models/gem_heal.glb',
  board_frame: '/assets/models/board_frame.glb',
  board_frame_z2: '/assets/models/board_frame_z2.glb',
  board_frame_z3: '/assets/models/board_frame_z3.glb',
  enemy_pedestal: '/assets/models/enemy_pedestal.glb',
  enemy_pedestal_z2: '/assets/models/enemy_pedestal_z2.glb',
  enemy_pedestal_z3: '/assets/models/enemy_pedestal_z3.glb',
  enemy_golem_stone: '/assets/models/enemy_golem_stone.glb',
  enemy_engine_rotor: '/assets/models/enemy_engine_rotor.glb',
  enemy_spire_courier: '/assets/models/enemy_spire_courier.glb',
  enemy_spire_balance: '/assets/models/enemy_spire_balance.glb',
  enemy_waterway_skimmer: '/assets/models/enemy_waterway_skimmer.glb',
  enemy_waterway_sluice: '/assets/models/enemy_waterway_sluice.glb',
  enemy_foundry_ladle: '/assets/models/enemy_foundry_ladle.glb',
  enemy_foundry_mantle: '/assets/models/enemy_foundry_mantle.glb',
  enemy_foundry_crucible: '/assets/models/enemy_foundry_crucible.glb',
  enemy_library_folio: '/assets/models/enemy_library_folio.glb',
  enemy_library_indexer: '/assets/models/enemy_library_indexer.glb',
  enemy_orbit_skiff: '/assets/models/enemy_orbit_skiff.glb',
  enemy_orbit_yoke: '/assets/models/enemy_orbit_yoke.glb',
  enemy_orbit_lance: '/assets/models/enemy_orbit_lance.glb',
  enemy_alignment_wing: '/assets/models/enemy_alignment_wing.glb',
  enemy_alignment_needle: '/assets/models/enemy_alignment_needle.glb',
  enemy_alignment_axis: '/assets/models/enemy_alignment_axis.glb',
  enemy_wave_reed: '/assets/models/enemy_wave_reed.glb',
  enemy_wave_resonator: '/assets/models/enemy_wave_resonator.glb',
  enemy_wave_crest: '/assets/models/enemy_wave_crest.glb',
  enemy_origin_pinion: '/assets/models/enemy_origin_pinion.glb',
  enemy_origin_plumb: '/assets/models/enemy_origin_plumb.glb',
  enemy_origin_portal: '/assets/models/enemy_origin_portal.glb',
  enemy_origin_zenith: '/assets/models/enemy_origin_zenith.glb',
  enemy_gallery_patrol: '/assets/models/enemy_gallery_patrol.glb',
  enemy_pendulum: '/assets/models/enemy_pendulum.glb',
  enemy_bulwark: '/assets/models/enemy_bulwark.glb',
  enemy_gear_hazard: '/assets/models/enemy_gear_hazard.glb',
  enemy_boss_colossus: '/assets/models/enemy_boss_colossus.glb',
  enemy_z2_phase_prism: '/assets/models/enemy_z2_phase_prism.glb',
  enemy_z2_circuit_warden: '/assets/models/enemy_z2_circuit_warden.glb',
  enemy_z2_boss_astrolabe: '/assets/models/enemy_z2_boss_astrolabe.glb',
  enemy_z3_prism_arbiter: '/assets/models/enemy_z3_prism_arbiter.glb',
  enemy_z3_veil_sentinel: '/assets/models/enemy_z3_veil_sentinel.glb',
  enemy_z3_boss_monolith: '/assets/models/enemy_z3_boss_monolith.glb',
  hazard_lock_intact: '/assets/models/hazard_lock_intact.glb',
  hazard_lock_cracked: '/assets/models/hazard_lock_cracked.glb',
  hazard_wire_post: '/assets/models/hazard_wire_post.glb',
  hazard_tape: '/assets/models/hazard_tape.glb',
  hazard_cloud: '/assets/models/hazard_cloud.glb',
  hazard_poison: '/assets/models/hazard_poison.glb',
};

export const ASSET_LOAD_TIERS = {
  core: [
    'gem_fire',
    'gem_water',
    'gem_wood',
    'gem_light',
    'gem_dark',
    'gem_heal',
    'board_frame',
    'enemy_pedestal',
    'enemy_golem_stone',
    'hazard_lock_intact',
    'hazard_lock_cracked',
    'hazard_wire_post',
    'hazard_tape',
    'hazard_cloud',
    'hazard_poison',
  ] as readonly AssetKey[],
  zone1Extra: [
    'enemy_gear_hazard',
    'enemy_boss_colossus',
    'enemy_gallery_patrol',
    'enemy_pendulum',
    'enemy_bulwark',
  ] as readonly AssetKey[],
  zone2: [
    'enemy_engine_rotor',
    'board_frame_z2',
    'enemy_pedestal_z2',
    'enemy_z2_phase_prism',
    'enemy_z2_circuit_warden',
    'enemy_z2_boss_astrolabe',
  ] as readonly AssetKey[],
  // Include reused silhouettes for a cold resume directly into the waterway.
  zone4: [
    'enemy_waterway_skimmer',
    'enemy_waterway_sluice',
    'enemy_engine_rotor',
    'enemy_spire_courier',
    'enemy_bulwark',
  ] as readonly AssetKey[],
  zone5: [
    'enemy_foundry_ladle',
    'enemy_foundry_mantle',
    'enemy_foundry_crucible',
    'enemy_engine_rotor',
    'enemy_pendulum',
  ] as readonly AssetKey[],
  zone6: ['enemy_library_folio', 'enemy_library_indexer'] as readonly AssetKey[],
  zone7: ['enemy_orbit_skiff', 'enemy_orbit_yoke', 'enemy_orbit_lance'] as readonly AssetKey[],
  zone8: [
    'enemy_alignment_wing',
    'enemy_alignment_needle',
    'enemy_alignment_axis',
  ] as readonly AssetKey[],
  zone9: ['enemy_wave_reed', 'enemy_wave_resonator', 'enemy_wave_crest'] as readonly AssetKey[],
  zone10: [
    'enemy_origin_pinion',
    'enemy_origin_plumb',
    'enemy_origin_portal',
    'enemy_origin_zenith',
  ] as readonly AssetKey[],
  zone3: [
    'enemy_spire_courier',
    'enemy_spire_balance',
    'board_frame_z3',
    'enemy_pedestal_z3',
    'enemy_z3_prism_arbiter',
    'enemy_z3_veil_sentinel',
    'enemy_z3_boss_monolith',
  ] as readonly AssetKey[],
} as const;

export const GEM_ASSET_BY_COLOR: Readonly<Record<OrbColor, AssetKey>> = {
  fire: 'gem_fire',
  water: 'gem_water',
  wood: 'gem_wood',
  light: 'gem_light',
  dark: 'gem_dark',
  heal: 'gem_heal',
};
