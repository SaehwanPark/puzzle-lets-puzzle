import { coordsEqual, getOrbAt, inBounds, replaceCellColor, swapCells } from '../../domain/board';
import { hasCloudAt, hasPoisonAt, hasTapeAt } from '../../domain/hazards';
import { findMatches } from '../../domain/matching';
import { activeBrushPaint } from '../../domain/resolution';
import { detectShapes } from '../../domain/shapes';
import type {
  Board,
  ControlIntent,
  GameConfig,
  GameState,
  GridCoord,
  Orb,
  OrbColor,
} from '../../domain/types';
import { ORTHO_DIRS } from '../board-scan';
import { planNoviceMoves } from '../run/novice';

export type Profile = 'ONE_SWAP' | 'ENTRY' | 'PUZZLE' | 'TACTICAL';

interface Candidate {
  board: Board;
  path: GridCoord[];
  score: number;
  poisonSteps: number;
  direction?: GridCoord;
  matched: OrbColor[];
}

function drag(path: GridCoord[], dtMs: number): ControlIntent[] {
  const from = path[0];
  const to = path.at(-1);
  if (!from || !to || path.length < 2) throw new Error('Missing legal drag');
  const intents: ControlIntent[] = [{ type: 'GRAB_OR_RELEASE', at: from }];
  for (const at of path.slice(1)) {
    intents.push(
      { type: 'MOVE_CURSOR', at, diagonalLock: false, phaseHover: false },
      { type: 'TICK', dtMs },
    );
  }
  return [...intents, { type: 'GRAB_OR_RELEASE', at: to }];
}

// Only score the visible, static board. Do not simulate refills, roulette ticks,
// damage or skill RNG. A committed input can therefore miss its intended match.
export function chooseDrag(state: GameState, config: GameConfig, profile: Profile) {
  const leader = config.party[state.leaderSlotIndex];
  if (!leader) throw new Error('Missing campaign leader');
  if (profile === 'ONE_SWAP') {
    return { intents: planNoviceMoves(state, leader.mainAttr), foundGoal: false };
  }

  const { board, hazards } = state;
  // Tape blocks a grab and every orthogonal landing. Its visible drops can
  // still complete a match from outside. Never assume a hover or erase tape.
  // Commit the full path without peeking. A cloud stays on its cell. An unknown
  // drop taken out of it stays unknown to this plan, as does a moving blind drop.
  const covered = new Set(
    board.cells.flatMap((cells, row) =>
      cells.flatMap((orb, col) => (hasCloudAt(hazards, { row, col }) ? [orb.id] : [])),
    ),
  );
  const visible = (orb: Orb, at: GridCoord) =>
    !orb.blindTurns && !covered.has(orb.id) && !hasCloudAt(hazards, at);
  const entry = profile === 'ENTRY';
  const dtMs = entry ? 1000 : 750;
  const brush = activeBrushPaint(state.activeBuffs);
  const goal = state.leaderSlotIndex === 3 ? 'heal' : leader.mainAttr;
  const protectSquare =
    profile === 'TACTICAL' &&
    state.encounter.enemies.some(
      (e) => e.hp > 0 && e.gimmicks.some((g) => g.kind === 'DAMAGE_VOID'),
    );
  const hurt = state.player.hp <= state.player.maxHp / 2;

  function extend(candidate: Candidate, step: GridCoord): Candidate | null {
    const { path } = candidate;
    const from = path.at(-1);
    if (!from) return null;
    const to = { row: from.row + step.row, col: from.col + step.col };
    if (
      !inBounds(board.dims, to) ||
      hasTapeAt(hazards, to) ||
      path.some((at) => coordsEqual(at, to))
    )
      return null;
    let next = swapCells(candidate.board, from, to);
    const painting = brush && brush.remainingMs > (path.length - 1) * dtMs;
    const orb = getOrbAt(next, from);
    if (painting && orb && orb.lockHp === 0 && visible(orb, from)) {
      next = replaceCellColor(next, from, brush.targetColor);
    }
    const clusters = findMatches(next, covered.size ? visible : 'visible');
    // Prefer an equally productive detour over walking into a marked cell.
    const risk = hasPoisonAt(hazards, to) && !(painting && config.brushCleansesEnteredPoison);
    const poisonSteps = candidate.poisonSteps + Number(risk);
    const matched = clusters.map((c) => c.color);
    const attacks = matched.filter((c) => c !== 'heal').length;
    // One more group beats a color preference. Entry stops valuing groups after two.
    const groups = entry ? Math.min(2, matched.length) : matched.length;
    const square =
      protectSquare &&
      clusters.some((c) =>
        detectShapes(c, board.dims, config.shapeOverlapMode).includes('square_3x3'),
      );
    const score =
      (attacks > 0 ? 5 : 0) +
      groups * 4 +
      (matched.includes(goal) ? 2 : 0) +
      (hurt && matched.includes('heal') ? 3 : 0) +
      (square ? 20 : 0);
    return { board: next, path: [...path, to], direction: step, score, matched, poisonSteps };
  }

  // Entry sees one starting cell in each column, rotating the scan on each turn.
  // Puzzle and Tactical share the same six-path beam after all one-step swaps.
  let frontier: Candidate[] = [];
  for (const [row, cells] of board.cells.entries()) {
    for (const col of cells.keys()) {
      if (hasTapeAt(hazards, { row, col })) continue;
      if (!entry || row === (col + state.turnNumber - 1) % board.dims.rows) {
        frontier.push({ board, path: [{ row, col }], score: 0, matched: [], poisonSteps: 0 });
      }
    }
  }
  const compare = (a: Candidate, b: Candidate) =>
    a.score !== b.score
      ? b.score - a.score
      : profile === 'TACTICAL'
        ? a.poisonSteps - b.poisonSteps
        : 0;
  let best: Candidate | undefined;
  for (let depth = 1; depth <= (entry ? 3 : 8); depth++) {
    const next: Candidate[] = [];
    for (const candidate of frontier) {
      for (const step of ORTHO_DIRS) {
        if (entry && candidate.direction && !coordsEqual(step, candidate.direction)) continue;
        const move = extend(candidate, step);
        if (!move) continue;
        next.push(move);
        if (!best || compare(move, best) < 0) best = move;
      }
    }
    frontier = entry ? next : next.sort(compare).slice(0, 6);
  }
  if (!best) throw new Error('No campaign move');
  return {
    intents: drag(best.path, dtMs),
    foundGoal: best.matched.includes(goal) && best.matched.some((c) => c !== 'heal'),
  };
}
