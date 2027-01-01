import type { BoardDimensions, GridCoord } from '../../domain/types';
import type { BoardRect } from '../../ports/renderer';
import { formationCenter } from '../formation';
import { LEFT_SPLIT_RATIO } from './constants';

export interface StageLayout {
  readonly width: number;
  readonly height: number;
  readonly leftWidth: number;
  readonly boardRect: BoardRect;
  readonly enemyIds: readonly string[];
  readonly enemyCenterX: number;
  readonly enemyCenterY: number;
}

/**
 * Computes the exact 2D board rectangle for the right-side puzzle zone.
 * Input uses pure 2D math against this rect — no 3D raycasting.
 */
export function computeStageLayout(
  width: number,
  height: number,
  dims: BoardDimensions,
  enemyIds: readonly string[] = [],
): StageLayout {
  const leftWidth = width * LEFT_SPLIT_RATIO;
  const rightWidth = width - leftWidth;

  const padX = Math.max(24, rightWidth * 0.08);
  const padY = Math.max(24, height * 0.12);
  const availW = Math.max(200, rightWidth - padX * 2);
  const availH = Math.max(200, height - padY * 2);

  const cellSize = Math.floor(Math.min(availW / dims.cols, availH / dims.rows));
  const boardW = cellSize * dims.cols;
  const boardH = cellSize * dims.rows;

  const boardRect: BoardRect = {
    x: Math.floor(leftWidth + (rightWidth - boardW) / 2),
    y: Math.floor((height - boardH) / 2) - 4,
    width: boardW,
    height: boardH,
    cellSize,
  };

  return {
    width,
    height,
    leftWidth,
    boardRect,
    enemyIds,
    enemyCenterX: Math.floor(leftWidth * 0.5),
    enemyCenterY: Math.floor(height * 0.52),
  };
}

export function boardPointToWorld(
  layout: StageLayout,
  px: number,
  py: number,
): { readonly x: number; readonly y: number } {
  return {
    x: px - layout.width / 2,
    y: layout.height / 2 - py,
  };
}

/** The models, projectiles and impact labels share fixed positions, even after a KO. */
export function enemyWorld(layout: StageLayout, id: string | undefined) {
  const i = id === undefined ? -1 : layout.enemyIds.indexOf(id);
  const offset = (formationCenter(i, layout.enemyIds.length) - 0.5) * layout.leftWidth;
  return boardPointToWorld(layout, layout.enemyCenterX + offset, layout.enemyCenterY);
}

export function cellToLocalXY(
  dims: BoardDimensions,
  row: number,
  col: number,
): { readonly x: number; readonly y: number } {
  return {
    x: col - dims.cols / 2 + 0.5,
    y: dims.rows / 2 - row - 0.5,
  };
}

export function clientToCellFromRect(
  px: number,
  py: number,
  boardRect: BoardRect,
  dims: BoardDimensions,
): GridCoord | null {
  const { x, y, width, height, cellSize } = boardRect;
  if (px < x || px >= x + width || py < y || py >= y + height) {
    return null;
  }
  const col = Math.floor((px - x) / cellSize);
  const row = Math.floor((py - y) / cellSize);
  if (row < 0 || row >= dims.rows || col < 0 || col >= dims.cols) return null;
  return { row, col };
}
