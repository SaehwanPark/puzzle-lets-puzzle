import type { Attribute, OrbColor, ShapeTag } from '../../domain/types';

export const LEFT_SPLIT_RATIO = 0.44;

/**
 * Dark slate board palette & cyan glow accent from docs/reference/sheet1-art-bible.png (section 03).
 */
export const BOARD_PALETTE = {
  deepest: 0x1c232e,
  darkSlate: 0x2c3545,
  midSlate: 0x3e4b5e,
  lightSlate: 0x5b6b80,
  cyanGlow: 0x52e5f5,
  cyanGlowCss: '#52e5f5',
  cyanFlash: 0xb5f6fc,
  inkOutline: 0x0b0f17,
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
    base: 0xef4444,
    light: 0xffb09c,
    dark: 0x881313,
    css: '#ef4444',
    lightCss: '#ff9b8f',
    label: '불',
  },
  water: {
    base: 0x2b9df4,
    light: 0xa8e6ff,
    dark: 0x0f3c73,
    css: '#2b9df4',
    lightCss: '#9be0ff',
    label: '물',
  },
  wood: {
    base: 0x22c55e,
    light: 0xb2f7c8,
    dark: 0x0d572a,
    css: '#22c55e',
    lightCss: '#a3f7bf',
    label: '목',
  },
  light: {
    base: 0xfacc15,
    light: 0xfff4b0,
    dark: 0x8c6200,
    css: '#facc15',
    lightCss: '#fff3a8',
    label: '빛',
  },
  dark: {
    base: 0x9b5de5,
    light: 0xe2c9ff,
    dark: 0x3b1566,
    css: '#9b5de5',
    lightCss: '#ddc2ff',
    label: '암',
  },
  heal: {
    base: 0xf45d9b,
    light: 0xffc4de,
    dark: 0x7f1242,
    css: '#f45d9b',
    lightCss: '#ffb8d6',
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
  two_way: { text: '2Way', color: '#fde047' },
  row: { text: '횡강', color: '#fb923c' },
  l_shape: { text: 'L 방어막', color: '#38bdf8' },
  cross: { text: '십자 ×2.5', color: '#c084fc' },
  square_3x3: { text: '3×3 관통', color: '#fbbf24' },
  vertical_heal: { text: '세로 추가타', color: '#f9a8d4' },
};

export type EnemyArchetypeKey = 'enemy_golem_stone' | 'enemy_gear_hazard' | 'enemy_boss_colossus';

export type AssetKey =
  | 'gem_fire'
  | 'gem_water'
  | 'gem_wood'
  | 'gem_light'
  | 'gem_dark'
  | 'gem_heal'
  | 'board_frame'
  | 'enemy_pedestal'
  | EnemyArchetypeKey
  | 'hazard_lock_intact'
  | 'hazard_lock_cracked'
  | 'hazard_wire_post'
  | 'hazard_tape'
  | 'hazard_cloud'
  | 'hazard_poison';

export const ENEMY_ARCHETYPE_KEYS: readonly EnemyArchetypeKey[] = [
  'enemy_golem_stone',
  'enemy_gear_hazard',
  'enemy_boss_colossus',
];

export const MODEL_PATHS: Readonly<Record<AssetKey, string>> = {
  gem_fire: '/assets/models/gem_fire.glb',
  gem_water: '/assets/models/gem_water.glb',
  gem_wood: '/assets/models/gem_wood.glb',
  gem_light: '/assets/models/gem_light.glb',
  gem_dark: '/assets/models/gem_dark.glb',
  gem_heal: '/assets/models/gem_heal.glb',
  board_frame: '/assets/models/board_frame.glb',
  enemy_pedestal: '/assets/models/enemy_pedestal.glb',
  enemy_golem_stone: '/assets/models/enemy_golem_stone.glb',
  enemy_gear_hazard: '/assets/models/enemy_gear_hazard.glb',
  enemy_boss_colossus: '/assets/models/enemy_boss_colossus.glb',
  hazard_lock_intact: '/assets/models/hazard_lock_intact.glb',
  hazard_lock_cracked: '/assets/models/hazard_lock_cracked.glb',
  hazard_wire_post: '/assets/models/hazard_wire_post.glb',
  hazard_tape: '/assets/models/hazard_tape.glb',
  hazard_cloud: '/assets/models/hazard_cloud.glb',
  hazard_poison: '/assets/models/hazard_poison.glb',
};

export const GEM_ASSET_BY_COLOR: Readonly<Record<OrbColor, AssetKey>> = {
  fire: 'gem_fire',
  water: 'gem_water',
  wood: 'gem_wood',
  light: 'gem_light',
  dark: 'gem_dark',
  heal: 'gem_heal',
};
