import { describe, expect, it } from 'vitest';
import { detectShapes } from '../src/domain/shapes';
import type { BoardDimensions, GridCoord, MatchCluster, OrbColor } from '../src/domain/types';

const DIMS_6X5: BoardDimensions = { rows: 5, cols: 6 };

function cluster(color: OrbColor, coords: readonly (readonly [number, number])[]): MatchCluster {
  const cells: GridCoord[] = coords.map(([row, col]) => ({ row, col }));
  return { color, cells };
}

describe('shapes contract', () => {
  it('detects all 6 shapes accurately (true positives)', () => {
    const twoWay = cluster('fire', [
      [0, 0],
      [0, 1],
      [0, 2],
      [0, 3],
    ]);
    expect(detectShapes(twoWay, DIMS_6X5, 'containment')).toEqual(['two_way']);

    const row = cluster('water', [
      [2, 0],
      [2, 1],
      [2, 2],
      [2, 3],
      [2, 4],
      [2, 5],
    ]);
    expect(detectShapes(row, DIMS_6X5, 'containment')).toEqual(['row']);

    const lShape = cluster('wood', [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 0],
      [2, 0],
    ]);
    expect(detectShapes(lShape, DIMS_6X5, 'containment')).toEqual(['l_shape']);

    const cross = cluster('light', [
      [1, 2],
      [2, 1],
      [2, 2],
      [2, 3],
      [3, 2],
    ]);
    expect(detectShapes(cross, DIMS_6X5, 'containment')).toEqual(['cross']);

    const squareCoords: [number, number][] = [];
    for (let r = 1; r <= 3; r += 1) {
      for (let c = 1; c <= 3; c += 1) {
        squareCoords.push([r, c]);
      }
    }
    expect(detectShapes(cluster('dark', squareCoords), DIMS_6X5, 'containment')).toEqual([
      'square_3x3',
    ]);

    const verticalHeal = cluster('heal', [
      [0, 4],
      [1, 4],
      [2, 4],
      [3, 4],
      [4, 4],
    ]);
    expect(detectShapes(verticalHeal, DIMS_6X5, 'containment')).toEqual(['vertical_heal']);
  });

  it('prevents false positives for exact topology shapes in larger blobs and heal orbs', () => {
    // 6-cell blob with an embedded 5-cell cross must NOT trigger cross or two_way.
    const crossPlusOne = cluster('fire', [
      [1, 2],
      [2, 1],
      [2, 2],
      [2, 3],
      [3, 2],
      [3, 3],
    ]);
    expect(detectShapes(crossPlusOne, DIMS_6X5, 'containment')).toEqual([]);

    // 4-cell heal match is NOT a two_way (attack-only shape).
    const healFour = cluster('heal', [
      [0, 0],
      [0, 1],
      [0, 2],
      [0, 3],
    ]);
    expect(detectShapes(healFour, DIMS_6X5, 'containment')).toEqual([]);
  });

  it('switches 3x3 and row overlap between containment and strict modes', () => {
    // 3x3 block (rows 0..2, cols 0..2) fused with rest of row 0 (cols 3..5) = 12 cells.
    const fusedCoords: [number, number][] = [];
    for (let r = 0; r <= 2; r += 1) {
      for (let c = 0; c <= 2; c += 1) {
        fusedCoords.push([r, c]);
      }
    }
    fusedCoords.push([0, 3], [0, 4], [0, 5]);
    const fused = cluster('fire', fusedCoords);

    expect(detectShapes(fused, DIMS_6X5, 'containment')).toEqual(['square_3x3', 'row']);
    expect(detectShapes(fused, DIMS_6X5, 'strict')).toEqual([]);
  });
});
