import { makeOrb } from '../domain/board';
import { applyHazardSpecs, emptyBoardHazards } from '../domain/hazards';
import { createInitialState } from '../domain/reducer';
import type { Board, GameState, OrbColor } from '../domain/types';
import type { ProvisionalConfig } from './types';
import {
  getTutorialDrill,
  tutorialBoardColors,
  tutorialEnemyPreset,
  type TutorialDrillId,
} from './tutorial';
import { withTutorialMoveTime } from './session-options';

function stampBoard(
  dims: Board['dims'],
  colors: readonly (readonly OrbColor[])[],
  startSeq: number,
): {
  readonly board: Board;
  readonly nextOrbSeq: number;
} {
  let seq = startSeq;
  const cells = colors.map((row) =>
    row.map((color) => {
      const orb = makeOrb(seq, color);
      seq += 1;
      return orb;
    }),
  );
  return { board: { dims, cells }, nextOrbSeq: seq };
}

export function buildTutorialGameplayConfig(
  base: ProvisionalConfig,
  drillId: TutorialDrillId,
): ProvisionalConfig {
  const drill = getTutorialDrill(drillId);
  const preset = tutorialEnemyPreset(drill);
  const timed = withTutorialMoveTime(base);
  return {
    ...timed,
    enemyPresets: [preset],
    defaultEnemyPresetId: preset.id,
  };
}

export function createTutorialBattleState(
  base: ProvisionalConfig,
  drillId: TutorialDrillId,
  seed: number,
): { readonly config: ProvisionalConfig; readonly state: GameState } {
  const config = buildTutorialGameplayConfig(base, drillId);
  const drill = getTutorialDrill(drillId);
  const initial = createInitialState(config, seed, config.defaultEnemyPresetId);
  const stamped = stampBoard(
    config.board,
    tutorialBoardColors(drill, config.board),
    initial.nextOrbSeq,
  );
  const applied = applyHazardSpecs(stamped.board, emptyBoardHazards(), drill.hazards, config);
  return {
    config,
    state: {
      ...initial,
      board: applied.board,
      hazards: applied.hazards,
      nextOrbSeq: stamped.nextOrbSeq,
      telegraphedHazards: [],
    },
  };
}
