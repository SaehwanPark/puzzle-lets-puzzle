import type {
  EnemyGimmick,
  EnemyPhaseTransition,
  EnemyPresetConfig,
  HazardSpec,
} from '../domain/types';
import type { FloorDef, RunConfig } from '../domain/run/run-types';
import type { DifficultyId } from './session-options';

type NormalSingleGimmick =
  | { readonly kind: 'hazard'; readonly hazard: HazardSpec['kind'] }
  | { readonly kind: 'combat'; readonly combat: EnemyGimmick['kind'] };

/**
 * [PROVISIONAL] Normal keeps one gimmick per 6–10F floor. Zone 1 is clear and zone 3 keeps
 * the current simultaneous multi-gimmick layouts.
 */
const NORMAL_SINGLE_GIMMICK_BY_FLOOR: Readonly<Record<number, NormalSingleGimmick>> = {
  6: { kind: 'hazard', hazard: 'lock' },
  7: { kind: 'combat', combat: 'DAMAGE_VOID' },
  8: { kind: 'hazard', hazard: 'roulette' },
  9: { kind: 'hazard', hazard: 'tape' },
  10: { kind: 'combat', combat: 'RESOLVE' },
};

function cloneHazard(spec: HazardSpec): HazardSpec {
  return spec.kind === 'wire'
    ? { ...spec, edges: spec.edges.map((edge) => ({ a: { ...edge.a }, b: { ...edge.b } })) }
    : spec.kind === 'lock'
      ? { ...spec, coords: spec.coords.map((coord) => ({ ...coord })) }
      : { ...spec, coords: spec.coords.map((coord) => ({ ...coord })) };
}

function cloneGimmick(gimmick: EnemyGimmick): EnemyGimmick {
  return { ...gimmick };
}

function hazardsOfKind(
  specs: readonly HazardSpec[] | undefined,
  kind: HazardSpec['kind'],
): HazardSpec[] {
  if (!specs) return [];
  return specs.filter((spec) => spec.kind === kind).map(cloneHazard);
}

function gimmicksOfKind(
  gimmicks: readonly EnemyGimmick[] | undefined,
  kind: EnemyGimmick['kind'],
): EnemyGimmick[] {
  if (!gimmicks) return [];
  return gimmicks.filter((gimmick) => gimmick.kind === kind).map(cloneGimmick);
}

function stripPhaseTransition(
  phase: EnemyPhaseTransition | undefined,
): EnemyPhaseTransition | undefined {
  if (!phase) return undefined;
  return {
    id: phase.id,
    hpRatioThreshold: phase.hpRatioThreshold,
    ...(phase.attrChange !== undefined ? { attrChange: phase.attrChange } : {}),
    ...(phase.nameChange !== undefined ? { nameChange: phase.nameChange } : {}),
    gimmicksReplace: [],
    hazardSpecs: [],
    hazardScriptReplace: [],
  };
}

function keepPhaseSingleGimmick(
  phase: EnemyPhaseTransition | undefined,
  keep: NormalSingleGimmick,
): EnemyPhaseTransition | undefined {
  if (!phase) return undefined;
  if (keep.kind === 'combat') {
    return {
      ...phase,
      gimmicksReplace: gimmicksOfKind(phase.gimmicksReplace, keep.combat),
      hazardSpecs: [],
      hazardScriptReplace: [],
    };
  }
  return {
    ...phase,
    gimmicksReplace: [],
    hazardSpecs: hazardsOfKind(phase.hazardSpecs, keep.hazard),
    hazardScriptReplace: hazardsOfKind(phase.hazardScriptReplace, keep.hazard),
  };
}

function resolvedFloorHazards(
  floor: FloorDef,
  presets: readonly EnemyPresetConfig[],
): {
  readonly initialHazards: readonly HazardSpec[];
  readonly telegraphs: FloorDef['initialTelegraphsOverride'];
  readonly hazardScript: readonly HazardSpec[];
  readonly gimmicks: readonly EnemyGimmick[];
  readonly phase: EnemyPhaseTransition | undefined;
} {
  const preset = presets.find((entry) => entry.id === floor.enemyPresetId);
  return {
    initialHazards: floor.initialHazardsOverride ?? preset?.initialHazards ?? [],
    telegraphs: floor.initialTelegraphsOverride ?? preset?.initialTelegraphs ?? [],
    hazardScript: floor.hazardScriptOverride ?? preset?.hazardScript ?? [],
    gimmicks: floor.enemyGimmicksOverride ?? preset?.gimmicks ?? [],
    phase: floor.phaseTransitionOverride ?? preset?.phaseTransition,
  };
}

function stripFloorGimmicks(floor: FloorDef): FloorDef {
  const next: FloorDef = {
    ...floor,
    enemyGimmicksOverride: [],
    initialHazardsOverride: [],
    initialTelegraphsOverride: [],
    hazardScriptOverride: [],
  };
  const phase = stripPhaseTransition(floor.phaseTransitionOverride);
  if (phase) {
    return { ...next, phaseTransitionOverride: phase };
  }
  return omitPhaseTransition(next);
}

function keepFloorSingleGimmick(
  floor: FloorDef,
  presets: readonly EnemyPresetConfig[],
  keep: NormalSingleGimmick,
): FloorDef {
  const resolved = resolvedFloorHazards(floor, presets);
  if (keep.kind === 'combat') {
    const next: FloorDef = {
      ...floor,
      enemyGimmicksOverride: gimmicksOfKind(resolved.gimmicks, keep.combat),
      initialHazardsOverride: [],
      initialTelegraphsOverride: [],
      hazardScriptOverride: [],
    };
    const phase = keepPhaseSingleGimmick(resolved.phase, keep);
    return phase ? { ...next, phaseTransitionOverride: phase } : stripPhaseKeep(next);
  }

  const telegraphs = (resolved.telegraphs ?? []).filter(
    (entry) => entry.hazard.kind === keep.hazard,
  );
  const next: FloorDef = {
    ...floor,
    enemyGimmicksOverride: [],
    initialHazardsOverride: hazardsOfKind(resolved.initialHazards, keep.hazard),
    initialTelegraphsOverride: telegraphs.map((entry) => ({
      ...entry,
      hazard: cloneHazard(entry.hazard),
    })),
    hazardScriptOverride: hazardsOfKind(resolved.hazardScript, keep.hazard),
  };
  const phase = keepPhaseSingleGimmick(resolved.phase, keep);
  return phase ? { ...next, phaseTransitionOverride: phase } : stripPhaseKeep(next);
}

function omitPhaseTransition(floor: FloorDef): FloorDef {
  return {
    id: floor.id,
    floorNumber: floor.floorNumber,
    title: floor.title,
    enemyPresetId: floor.enemyPresetId,
    enemyMaxHp: floor.enemyMaxHp,
    reward: floor.reward,
    ...(floor.badge !== undefined ? { badge: floor.badge } : {}),
    ...(floor.enemyNameOverride !== undefined
      ? { enemyNameOverride: floor.enemyNameOverride }
      : {}),
    ...(floor.enemyAttrOverride !== undefined
      ? { enemyAttrOverride: floor.enemyAttrOverride }
      : {}),
    ...(floor.enemyGimmicksOverride !== undefined
      ? { enemyGimmicksOverride: floor.enemyGimmicksOverride }
      : {}),
    ...(floor.initialHazardsOverride !== undefined
      ? { initialHazardsOverride: floor.initialHazardsOverride }
      : {}),
    ...(floor.initialTelegraphsOverride !== undefined
      ? { initialTelegraphsOverride: floor.initialTelegraphsOverride }
      : {}),
    ...(floor.hazardScriptOverride !== undefined
      ? { hazardScriptOverride: floor.hazardScriptOverride }
      : {}),
  };
}

function stripPhaseKeep(floor: FloorDef): FloorDef {
  return omitPhaseTransition(floor);
}

export function projectFloorForDifficulty(
  floor: FloorDef,
  difficulty: DifficultyId,
  presets: readonly EnemyPresetConfig[],
): FloorDef {
  // Authored encounters already contain their difficulty-specific A/G/O data.
  if (difficulty === 'hard' || floor.encounter) {
    return floor;
  }
  if (difficulty === 'easy' || floor.floorNumber <= 5) {
    return stripFloorGimmicks(floor);
  }
  const single = NORMAL_SINGLE_GIMMICK_BY_FLOOR[floor.floorNumber];
  if (single) {
    return keepFloorSingleGimmick(floor, presets, single);
  }
  return floor;
}

export function projectRunConfigForDifficulty(
  runConfig: RunConfig,
  difficulty: DifficultyId,
  presets: readonly EnemyPresetConfig[],
): RunConfig {
  if (difficulty === 'hard') {
    return runConfig;
  }
  return {
    ...runConfig,
    floors: runConfig.floors.map((floor) => projectFloorForDifficulty(floor, difficulty, presets)),
  };
}
