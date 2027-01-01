import type { RunZone } from '../domain/run/run-types';
import type { BoardDimensions, DomainEvent, GameState, GridCoord } from '../domain/types';

export interface PointerVisualState {
  readonly x: number;
  readonly y: number;
  readonly insideBoard: boolean;
  readonly hoveredCell: GridCoord | null;
  readonly diagonalLock: boolean;
  readonly phaseHover: boolean;
}

export interface BoardRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly cellSize: number;
}

export interface ScreenPoint {
  readonly x: number;
  readonly y: number;
}

export type StageZone = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface AssetLoadStatus {
  readonly phase: 'loading' | 'ready';
  readonly zone: StageZone;
  readonly loaded: number;
  readonly total: number;
}

export interface StageContext {
  /** Theme pack and backdrop are separate from the progress zone ordinal. */
  readonly backdrop: RunZone['backdrop'];
  readonly floorNumber: number | null;
  readonly zone: StageZone;
}

export interface StageRendererPort {
  render(state: GameState, pointer: PointerVisualState, dtMs: number): void;
  onEvents(events: readonly DomainEvent[]): void;
  setStageContext?(context: StageContext): void;
  getBoardRect(): BoardRect;
  getEnemySpeechAnchor?(): ScreenPoint;
  clientToCell(clientX: number, clientY: number, dims: BoardDimensions): GridCoord | null;
  clientToBoardPoint(clientX: number, clientY: number): { readonly x: number; readonly y: number };
  resize(): void;
  reset(): void;
  destroy(): void;
}
