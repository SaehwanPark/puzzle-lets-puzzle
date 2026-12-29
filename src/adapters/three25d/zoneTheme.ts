import { getZoneIndex } from '../../domain/run/run-battle-bridge';
import { type AssetKey, BOARD_PALETTE } from './constants';

export type ZoneId = 1 | 2 | 3;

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
 * Zone 1 (1-5F, 석조 회랑): cool slate/limestone pedestal, blue-white rim light, matte stone bezel.
 * Keeps Slice 4c look essentially intact.
 */
const ZONE_1_THEME: ZoneTheme = {
  id: 1,
  label: '석조 회랑',
  pedestalKey: 'enemy_pedestal',
  boardFrameKey: 'board_frame',
  clearColor: 0x0f1520,
  hemiSky: 0xe0f2fe,
  hemiGround: 0x1e293b,
  hemiIntensity: 0.58,
  ambientIntensity: 0.14,
  keyColor: 0xfffaf0,
  keyIntensity: 2.05,
  rimColor: 0x67e8f9,
  rimIntensity: 0.92,
  bounceColor: 0xfde68a,
  bounceIntensity: 0.28,
  dividerColor: BOARD_PALETTE.midSlate,
  enemyRimColor: 0x7dd3fc,
  enemyRimStrength: 0.34,
  tileColorA: BOARD_PALETTE.darkSlate,
  tileColorB: BOARD_PALETTE.deepest,
  idleTimerColor: BOARD_PALETTE.lightSlate,
  showBackdropRings: false,
  backdropRingColors: [0x38bdf8, 0x64748b, 0x1e293b],
  backdropRingOpacity: 0,
};

/**
 * Zone 2 (6-10F, 정밀 기관실): obsidian/brushed brass pedestal, warm amber/copper rim light,
 * slowly rotating geometric backdrop rings, hairline brass bezel. Board tiles remain calm dark slate.
 */
const ZONE_2_THEME: ZoneTheme = {
  id: 2,
  label: '정밀 기관실',
  pedestalKey: 'enemy_pedestal_z2',
  boardFrameKey: 'board_frame_z2',
  clearColor: 0x121218,
  hemiSky: 0xfef3c7,
  hemiGround: 0x1c1917,
  hemiIntensity: 0.54,
  ambientIntensity: 0.15,
  keyColor: 0xfff2dc,
  keyIntensity: 2.1,
  rimColor: 0xf59e0b,
  rimIntensity: 1.02,
  bounceColor: 0xc2783e,
  bounceIntensity: 0.38,
  dividerColor: 0x7a5b32,
  enemyRimColor: 0xfbbf24,
  enemyRimStrength: 0.38,
  tileColorA: 0x262d39,
  tileColorB: 0x191e27,
  idleTimerColor: 0x9c7a44,
  showBackdropRings: true,
  backdropRingColors: [0xc99b52, 0x8f542c, 0x3f362c],
  backdropRingOpacity: 0.24,
};

/**
 * Zone 3 (11-15F, 천칭 첨탑): matte titanium, deep indigo, glass prisms, cold platinum/cyan
 * rim light with subtle violet accent. Board tiles remain calm low-saturation dark slate.
 */
const ZONE_3_THEME: ZoneTheme = {
  id: 3,
  label: '천칭 첨탑',
  pedestalKey: 'enemy_pedestal_z3',
  boardFrameKey: 'board_frame_z3',
  clearColor: 0x0b1020,
  hemiSky: 0xdbeafe,
  hemiGround: 0x161430,
  hemiIntensity: 0.56,
  ambientIntensity: 0.14,
  keyColor: 0xf1f5f9,
  keyIntensity: 2.18,
  rimColor: 0xcbe8ff,
  rimIntensity: 1.08,
  bounceColor: 0x8b5cf6,
  bounceIntensity: 0.34,
  dividerColor: 0x4f6180,
  enemyRimColor: 0x93e5ff,
  enemyRimStrength: 0.38,
  tileColorA: 0x222938,
  tileColorB: 0x161b26,
  idleTimerColor: 0x7a8ca8,
  showBackdropRings: true,
  backdropRingColors: [0x94a3b8, 0x67e8f9, 0x6d28d9],
  backdropRingOpacity: 0.22,
};

export const ZONE_THEMES: Readonly<Record<ZoneId, ZoneTheme>> = {
  1: ZONE_1_THEME,
  2: ZONE_2_THEME,
  3: ZONE_3_THEME,
};

export function resolveZoneId(floorNumber: number): ZoneId {
  const idx = getZoneIndex(floorNumber, 5);
  if (idx >= 3) return 3;
  if (idx === 2) return 2;
  return 1;
}

export function getZoneTheme(zoneId: ZoneId): ZoneTheme {
  return ZONE_THEMES[zoneId];
}
