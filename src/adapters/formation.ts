/** Fraction of the left pane shared by the GLB, impact point and native target button. */
export function formationCenter(slot: number, count: number): number {
  if (slot < 0 || count < 2) return 0.5;
  return 0.5 + (slot - (count - 1) / 2) * (count === 3 ? 0.31 : 0.44);
}
