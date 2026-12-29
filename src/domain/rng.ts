export interface RngStep {
  readonly value: number;
  readonly nextState: number;
}

/**
 * Pure Mulberry32 step. Returns a float in [0, 1) and the next 32-bit seed state.
 */
export function nextRandom(state: number): RngStep {
  const nextState = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(nextState ^ (nextState >>> 15), 1 | nextState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextState };
}

export function nextInt(state: number, maxExclusive: number): RngStep {
  const step = nextRandom(state);
  return {
    value: Math.floor(step.value * maxExclusive),
    nextState: step.nextState,
  };
}
