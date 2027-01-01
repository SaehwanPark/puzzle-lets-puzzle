import { getZoneIndex } from '../../domain/run/run-battle-bridge';
import type { FloorDef, RunZone } from '../../domain/run/run-types';
import type { StageContext } from '../../ports/renderer';
import type { AssetKey } from './constants';

export type ZoneId = StageContext['zone'];

export type PedestalKey = 'enemy_pedestal' | 'enemy_pedestal_z2' | 'enemy_pedestal_z3';
export type BoardFrameKey = 'board_frame' | 'board_frame_z2' | 'board_frame_z3';

export interface ZoneTheme {
  readonly id: ZoneId;
  readonly label: string;
  readonly pedestalKey: Extract<AssetKey, PedestalKey>;
  readonly boardFrameKey: Extract<AssetKey, BoardFrameKey>;
  readonly clearColor: number;
  readonly hemiSky: number;
  readonly hemiGround: number;
  readonly hemiIntensity: number;
  readonly ambientIntensity: number;
  readonly keyColor: number;
  readonly keyIntensity: number;
  readonly rimColor: number;
  readonly rimIntensity: number;
  readonly bounceColor: number;
  readonly bounceIntensity: number;
  readonly dividerColor: number;
  readonly enemyRimColor: number;
  readonly enemyRimStrength: number;
  /** Low-saturation dark slate board tiles preserve 6-gem readability in every zone. */
  readonly tileColorA: number;
  readonly tileColorB: number;
  readonly idleTimerColor: number;
  readonly showBackdropRings: boolean;
  readonly backdropRingColors: readonly [number, number, number];
  readonly backdropRingOpacity: number;
}

/**
 * Zone 1 (1-5F, 석조 회랑): cool obsidian basalt colonnade backdrop, weathered dark stone pedestal,
 * crisp platinum-cyan silhouette rim light, matte gunmetal board bezel.
 */
const ZONE_1_THEME: ZoneTheme = {
  id: 1,
  label: '석조 회랑',
  pedestalKey: 'enemy_pedestal',
  boardFrameKey: 'board_frame',
  clearColor: 0x0b0e14,
  hemiSky: 0xd0d9e6,
  hemiGround: 0x161b24,
  hemiIntensity: 0.56,
  ambientIntensity: 0.14,
  keyColor: 0xf4f1ea,
  keyIntensity: 2.0,
  rimColor: 0x9ab3c7,
  rimIntensity: 0.95,
  bounceColor: 0x9a8b74,
  bounceIntensity: 0.24,
  dividerColor: 0x222834,
  enemyRimColor: 0x9ab3c7,
  enemyRimStrength: 0.42,
  tileColorA: 0x212836,
  tileColorB: 0x1b212d,
  idleTimerColor: 0x2f3747,
  showBackdropRings: false,
  backdropRingColors: [0x6bb8c9, 0x475569, 0x1e2431],
  backdropRingOpacity: 0,
};

/**
 * Legacy zone 2 (6-10F, 정밀 기관실): obsidian & antique brass pedestal, dark brass arch/ring backdrop,
 * muted amber rim light. Board tiles sit slightly brighter than the app backdrop with calm contrast.
 */
const ZONE_2_THEME: ZoneTheme = {
  id: 2,
  label: '정밀 기관실',
  pedestalKey: 'enemy_pedestal_z2',
  boardFrameKey: 'board_frame_z2',
  clearColor: 0x0e0d10,
  hemiSky: 0xe6dcc8,
  hemiGround: 0x191614,
  hemiIntensity: 0.52,
  ambientIntensity: 0.14,
  keyColor: 0xf5ecdc,
  keyIntensity: 2.05,
  rimColor: 0xc2985e,
  rimIntensity: 0.96,
  bounceColor: 0x8f6239,
  bounceIntensity: 0.34,
  dividerColor: 0x2c2824,
  enemyRimColor: 0xbfa36f,
  enemyRimStrength: 0.42,
  tileColorA: 0x232833,
  tileColorB: 0x1c212b,
  idleTimerColor: 0x3b352c,
  showBackdropRings: true,
  backdropRingColors: [0x9e8758, 0x6e5336, 0x363029],
  backdropRingOpacity: 0.15,
};

/**
 * Zone 3 (11-15F, 천칭 첨탑): matte titanium & deep indigo monolith spires, cold platinum/ice-cyan
 * rim light with subtle amethyst undertone. Board tiles remain calm low-saturation dark slate.
 */
const ZONE_3_THEME: ZoneTheme = {
  id: 3,
  label: '천칭 첨탑',
  pedestalKey: 'enemy_pedestal_z3',
  boardFrameKey: 'board_frame_z3',
  clearColor: 0x0a0c16,
  hemiSky: 0xd4deee,
  hemiGround: 0x141328,
  hemiIntensity: 0.55,
  ambientIntensity: 0.14,
  keyColor: 0xedf1f7,
  keyIntensity: 2.1,
  rimColor: 0xb2ccdf,
  rimIntensity: 1.02,
  bounceColor: 0x6e5c9c,
  bounceIntensity: 0.3,
  dividerColor: 0x252b3d,
  enemyRimColor: 0xa2bfd4,
  enemyRimStrength: 0.42,
  tileColorA: 0x212636,
  tileColorB: 0x1b1f2d,
  idleTimerColor: 0x313a4d,
  showBackdropRings: true,
  backdropRingColors: [0x7c8aa3, 0x6bb8c9, 0x5c4a8a],
  backdropRingOpacity: 0.14,
};

export const ZONE_THEMES: Readonly<Record<ZoneId, ZoneTheme>> = {
  1: ZONE_1_THEME,
  2: ZONE_2_THEME,
  3: ZONE_3_THEME,
  4: {
    ...ZONE_1_THEME,
    id: 4,
    label: '고요한 수맥',
    clearColor: 0x09161e,
    hemiSky: 0xc0dde1,
    hemiGround: 0x15475b,
    keyColor: 0xfff5de,
    keyIntensity: 2.16,
    rimColor: 0x97e4ee,
    rimIntensity: 1.21,
    bounceColor: 0x93d6de,
    bounceIntensity: 0.38,
    dividerColor: 0x273b44,
    enemyRimColor: 0x98d1d6,
  },
  // A cool clerestory and a narrow ochre reflection from the tapping channels.
  // Retain the neutral board, timer and frame of the gallery.
  5: {
    ...ZONE_1_THEME,
    id: 5,
    label: '적열 제련실',
    clearColor: 0x10141c,
    hemiSky: 0xc6d5e7,
    hemiGround: 0x87452c,
    keyColor: 0xfff4e7,
    keyIntensity: 2.08,
    rimColor: 0xb9daff,
    rimIntensity: 1.31,
    bounceColor: 0xffad71,
    bounceIntensity: 0.52,
    dividerColor: 0x323134,
    enemyRimColor: 0xe7c390,
  },
  6: {
    ...ZONE_1_THEME,
    id: 6,
    label: '음영 도서관',
    clearColor: 0x080f19,
    hemiSky: 0xc4d5ea,
    hemiGround: 0x253146,
    keyColor: 0xd7edff,
    keyIntensity: 2.27,
    rimColor: 0x92ecda,
    rimIntensity: 1.53,
    bounceColor: 0xd8ac7e,
    bounceIntensity: 0.55,
    dividerColor: 0x253640,
    enemyRimColor: 0xb7dade,
  },
  7: {
    ...ZONE_1_THEME,
    id: 7,
    label: '쌍궤 회랑',
    clearColor: 0x0d0d1c,
    hemiSky: 0xd5daf5,
    hemiGround: 0x353047,
    keyColor: 0xffebd8,
    keyIntensity: 2.32,
    rimColor: 0xa3ccff,
    rimIntensity: 1.76,
    bounceColor: 0xf49e74,
    bounceIntensity: 0.52,
    dividerColor: 0x343041,
    enemyRimColor: 0xabbce7,
  },
  8: {
    ...ZONE_1_THEME,
    id: 8,
    label: '흑백 정렬실',
    clearColor: 0x0c1019,
    hemiSky: 0xd5e2ef,
    hemiGround: 0x3a3848,
    keyColor: 0xfff3dd,
    keyIntensity: 2.09,
    rimColor: 0xc7e6ff,
    rimIntensity: 2.03,
    bounceColor: 0xd0c1a0,
    bounceIntensity: 0.53,
    dividerColor: 0x353942,
    enemyRimColor: 0xe0e6ed,
  },
  9: {
    ...ZONE_1_THEME,
    id: 9,
    label: '파동 관문',
    clearColor: 0x07191e,
    hemiSky: 0xb7d6e3,
    hemiGround: 0x343345,
    keyColor: 0xf4f4e1,
    keyIntensity: 2.16,
    rimColor: 0x89d4d2,
    rimIntensity: 1.86,
    bounceColor: 0xe7b395,
    bounceIntensity: 0.59,
    dividerColor: 0x2b4245,
    enemyRimColor: 0xafdfdd,
  },
  10: {
    ...ZONE_1_THEME,
    id: 10,
    label: '근원의 첨탑',
    clearColor: 0x11162e,
    hemiSky: 0xcaceec,
    hemiGround: 0x2a2844,
    keyColor: 0xffecdf,
    keyIntensity: 2.28,
    rimColor: 0xffbc7b,
    rimIntensity: 2.14,
    bounceColor: 0xb5ceff,
    bounceIntensity: 0.63,
    dividerColor: 0x443848,
    enemyRimColor: 0xf3cd92,
  },
};

// A cold return from the lift deck, without changing the old brass room or board tiles.
const ENGINE_THEME: ZoneTheme = {
  ...ZONE_2_THEME,
  clearColor: 0x0b1016,
  hemiSky: 0xc2dfed,
  hemiGround: 0x273545,
  keyColor: 0xe7f4ff,
  rimColor: 0x85cbe6,
  rimIntensity: 1.13,
  bounceColor: 0xb2a293,
  dividerColor: 0x273642,
  enemyRimColor: 0x9bc4d5,
  showBackdropRings: false,
};

const SPIRE_THEME: ZoneTheme = {
  ...ZONE_3_THEME,
  hemiSky: 0xd8d2ee,
  hemiGround: 0x393354,
  keyColor: 0xffebd0,
  keyIntensity: 2.38,
  rimColor: 0xbac9ff,
  rimIntensity: 1.26,
  bounceColor: 0xb9aadd,
  showBackdropRings: false,
};

export function stageTheme(context: StageContext): ZoneTheme {
  if (context.backdrop === 'spire') return SPIRE_THEME;
  return context.backdrop === 'engine' ? ENGINE_THEME : getZoneTheme(context.zone);
}

const packs: Record<RunZone['theme'], ZoneId> = {
  stone: 1,
  machinery: 2,
  spire: 3,
  waterway: 4,
  foundry: 5,
  library: 6,
  orbit: 7,
  alignment: 8,
  wave: 9,
  origin: 10,
};

export function stageForFloor(floor?: FloorDef): StageContext {
  if (floor?.zone) {
    return {
      floorNumber: floor.floorNumber,
      zone: packs[floor.zone.theme],
      backdrop: floor.zone.backdrop,
    };
  }
  const zone = floor ? resolveZoneId(floor.floorNumber) : 1;
  return {
    floorNumber: floor?.floorNumber ?? null,
    zone,
    backdrop: zone === 1 ? 'gallery' : 'procedural',
  };
}

/** Compatibility with the original 15 floors and their bookmarks only. */
export function resolveZoneId(floorNumber: number): ZoneId {
  const idx = getZoneIndex(floorNumber, 5);
  if (idx >= 3) return 3;
  if (idx === 2) return 2;
  return 1;
}

export function getZoneTheme(zoneId: ZoneId): ZoneTheme {
  return ZONE_THEMES[zoneId];
}
