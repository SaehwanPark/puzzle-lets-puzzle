import { makeOrb } from '../../domain/board';
import {
  ATTRIBUTES,
  type Attribute,
  type Board,
  type BoardDimensions,
  type OrbColor,
} from '../../domain/types';

export const DECK_EXAMPLES = {
  single: '1콤보',
  heal: '2콤보',
  three: '3콤보',
  five: '5콤보',
  double: '같은 색 두 묶음',
  four: '4개 직선',
  line5: '5개 직선',
  row: '가로줄',
  square: '3×3',
  cross: '회복십자',
};
export type DeckExample = keyof typeof DECK_EXAMPLES;

/** Fixed end positions. The two alternating fillers never extend a matched run. */
export function exampleBoard(dims: BoardDimensions, attr: Attribute, example: DeckExample): Board {
  const [second, third, fourth, spare] = ATTRIBUTES.filter((color) => color !== attr);
  if (!second || !third || !fourth || !spare) throw new Error('Five attack colors required');
  const groups: Record<DeckExample, OrbColor[]> = {
    single: [attr],
    heal: [attr, 'heal'],
    three: [attr, second, 'heal'],
    five: [attr, second, third, fourth, 'heal'],
    double: [attr],
    four: [attr],
    line5: [attr],
    row: [attr],
    square: [attr],
    cross: [attr],
  };
  const colorAt = (row: number, col: number): OrbColor => {
    if (row === 0 && ((example === 'four' && col < 4) || (example === 'line5' && col < 5)))
      return attr;
    if (example === 'row' && row === 0) return attr;
    if (example === 'double' && row === 2 && col < 3) return attr;
    if (example === 'square' && row < 3 && col < 3) return attr;
    if (example === 'cross' && Math.abs(row - 2) + Math.abs(col - 4) <= 1) return 'heal';
    const group = groups[example][row];
    if (col < 3 && group) return group;
    return (row + col) % 2 === 0 ? third : spare;
  };
  const cells = Array.from({ length: dims.rows }, (_, row) =>
    Array.from({ length: dims.cols }, (_, col) =>
      makeOrb(row * dims.cols + col, colorAt(row, col)),
    ),
  );
  return { dims, cells };
}
