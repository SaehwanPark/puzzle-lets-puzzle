import { encounterHp, focusEnemy } from '../domain/encounter';
import { buildFloorBattleConfig } from '../domain/run/run-battle-bridge';
import { createInitialRunState } from '../domain/run/run-reducer';
import type { EvolutionBranchId } from '../domain/run/run-evolution';
import type { RunConfig, RunIntent, RunState } from '../domain/run/run-types';
import { pickSkilledRotateAnchor, pickSkilledSkillSlot, planTurnMoves } from '../sim/policy';
import type { GameConfig } from '../domain/types';

export interface RunDebugBridge {
  getState: () => RunState;
  dispatch: (intent: RunIntent) => void;
  setDevScenario: (options: {
    readonly floorIndex: number;
    readonly phase?: RunState['phase'];
    readonly activeUnitIds?: readonly string[];
    readonly benchUnitIds?: readonly string[];
    readonly pendingDraftUnitIds?: readonly string[];
    readonly evolvedUnits?: Readonly<Record<string, EvolutionBranchId>>;
    readonly startBattle?: boolean;
  }) => void;
  stepOneTurn: () => {
    readonly phase: RunState['phase'];
    readonly enemyHp: number;
    readonly enemyAttr: string | null;
    readonly phaseTransitioned: boolean;
    readonly hp: number;
  };
  playBattleToEnd: (maxTurns?: number) => {
    readonly phase: RunState['phase'];
    readonly turns: number;
    readonly hp: number;
  };
  playDefeatBattle: (maxTurns?: number) => {
    readonly phase: RunState['phase'];
    readonly turns: number;
    readonly hp: number;
  };
}

declare global {
  interface Window {
    __PUZZLE_DEBUG__?: RunDebugBridge;
  }
}

/**
 * Dev-only deterministic verification bridge loaded exclusively when
 * `import.meta.env.DEV && new URLSearchParams(window.location.search).has('debug')`.
 * Emits genuine ControlIntent[] through the real reduceRun -> reduce pipeline
 * without modifying combat rules or enemy HP.
 */
export function attachRunDebugHook(
  getState: () => RunState,
  dispatch: (intent: RunIntent) => void,
  runConfig: RunConfig,
  gameConfig: GameConfig,
  replaceState?: (next: RunState) => void,
): void {
  const driveNonInteractivePhases = (): void => {
    let guard = 0;
    while (guard < 400) {
      guard += 1;
      const st = getState();
      if (st.phase !== 'BATTLE' || st.battle === null) return;
      const pk = st.battle.phase.kind;
      if (pk === 'RESOLVING' || pk === 'ENEMY_ACTING') {
        dispatch({ type: 'BATTLE_INTENT', intent: { type: 'TICK', dtMs: 500 } });
      } else if (pk === 'MOVING') {
        dispatch({ type: 'BATTLE_INTENT', intent: { type: 'TICK', dtMs: 2000 } });
      } else {
        return;
      }
    }
  };

  window.__PUZZLE_DEBUG__ = {
    getState,
    dispatch,
    setDevScenario(options) {
      if (!replaceState) return;
      const base = createInitialRunState(runConfig, gameConfig, getState().runSeed);
      const poolById = new Map(runConfig.unitPool.map((u) => [u.id, u]));
      const activeIds = options.activeUnitIds ?? base.activeUnitIds;
      const benchIds = options.benchUnitIds ?? base.benchUnitIds;
      const rosterIds = [...new Set([...activeIds, ...benchIds])];
      const roster = rosterIds
        .map((id) => poolById.get(id))
        .filter((u): u is NonNullable<typeof u> => u !== undefined);
      const floorIndex = Math.max(0, Math.min(runConfig.floors.length - 1, options.floorIndex));
      const next: RunState = {
        ...base,
        floorIndex,
        phase: options.phase ?? 'SCOUT',
        roster: roster.length > 0 ? roster : base.roster,
        activeUnitIds: roster.length > 0 ? activeIds : base.activeUnitIds,
        benchUnitIds: roster.length > 0 ? benchIds : base.benchUnitIds,
        evolvedUnits: options.evolvedUnits ?? {},
        pendingDraftUnitIds: options.pendingDraftUnitIds ?? [],
        pendingBonusOptions:
          options.phase === 'BONUS_REWARD'
            ? (runConfig.floors[floorIndex]?.serviceOffer ?? runConfig.bonusPool)
            : [],
        lastBattleTurns: 3,
        lastFloorHealAmount: 20,
        battle: null,
      };
      replaceState(next);
      if (options.startBattle) {
        dispatch({ type: 'START_FLOOR_BATTLE' });
      }
    },
    stepOneTurn() {
      const st = getState();
      if (st.phase !== 'BATTLE' || st.battle === null) {
        return {
          phase: st.phase,
          enemyHp: st.battle ? encounterHp(st.battle) : 0,
          enemyAttr: st.battle ? focusEnemy(st.battle).attr : null,
          phaseTransitioned:
            st.battle?.encounter.enemies.some((e) => e.phaseTransitionTriggered) ?? false,
          hp: st.playerHp,
        };
      }
      driveNonInteractivePhases();
      const ready = getState();
      if (ready.phase === 'BATTLE' && ready.battle !== null) {
        const battleConfig = buildFloorBattleConfig(ready, runConfig, gameConfig);
        const skillSlot = pickSkilledSkillSlot(ready.battle, battleConfig);
        if (skillSlot !== null) {
          dispatch({
            type: 'BATTLE_INTENT',
            intent: { type: 'TRIGGER_SKILL_SLOT', slotIndex: skillSlot },
          });
        }
        const afterSkill = getState();
        if (afterSkill.phase === 'BATTLE' && afterSkill.battle !== null) {
          const rotateAnchor = pickSkilledRotateAnchor(afterSkill.battle, battleConfig);
          if (rotateAnchor !== null) {
            dispatch({
              type: 'BATTLE_INTENT',
              intent: { type: 'AUX_ROTATE_2X2', anchor: rotateAnchor },
            });
          }
          const afterRotate = getState();
          if (afterRotate.phase === 'BATTLE' && afterRotate.battle !== null) {
            const intents = planTurnMoves(afterRotate.battle, battleConfig, 'SKILLED');
            for (const intent of intents) {
              if (getState().phase !== 'BATTLE') break;
              dispatch({ type: 'BATTLE_INTENT', intent });
            }
          }
        }
        driveNonInteractivePhases();
      }
      const end = getState();
      return {
        phase: end.phase,
        enemyHp: end.battle ? encounterHp(end.battle) : 0,
        enemyAttr: end.battle ? focusEnemy(end.battle).attr : null,
        phaseTransitioned:
          end.battle?.encounter.enemies.some((e) => e.phaseTransitionTriggered) ?? false,
        hp: end.playerHp,
      };
    },
    playBattleToEnd(maxTurns = 30) {
      let turns = 0;
      while (turns < maxTurns) {
        const st = getState();
        if (st.phase !== 'BATTLE' || st.battle === null) break;
        driveNonInteractivePhases();
        const ready = getState();
        if (ready.phase !== 'BATTLE' || ready.battle === null) break;
        const battleConfig = buildFloorBattleConfig(ready, runConfig, gameConfig);

        const skillSlot = pickSkilledSkillSlot(ready.battle, battleConfig);
        if (skillSlot !== null) {
          dispatch({
            type: 'BATTLE_INTENT',
            intent: { type: 'TRIGGER_SKILL_SLOT', slotIndex: skillSlot },
          });
        }
        const afterSkill = getState();
        if (afterSkill.phase !== 'BATTLE' || afterSkill.battle === null) break;

        const rotateAnchor = pickSkilledRotateAnchor(afterSkill.battle, battleConfig);
        if (rotateAnchor !== null) {
          dispatch({
            type: 'BATTLE_INTENT',
            intent: { type: 'AUX_ROTATE_2X2', anchor: rotateAnchor },
          });
        }
        const afterRotate = getState();
        if (afterRotate.phase !== 'BATTLE' || afterRotate.battle === null) break;

        const intents = planTurnMoves(afterRotate.battle, battleConfig, 'SKILLED');
        for (const intent of intents) {
          const cur = getState();
          if (cur.phase !== 'BATTLE') break;
          dispatch({ type: 'BATTLE_INTENT', intent });
        }
        driveNonInteractivePhases();
        turns += 1;
      }
      const end = getState();
      return { phase: end.phase, turns, hp: end.playerHp };
    },
    playDefeatBattle(maxTurns = 40) {
      let turns = 0;
      while (turns < maxTurns) {
        const st = getState();
        if (st.phase !== 'BATTLE' || st.battle === null) break;
        driveNonInteractivePhases();
        const ready = getState();
        if (ready.phase !== 'BATTLE' || ready.battle === null) break;
        // Legitimate pass turn: grab an orb and wait out the move timer so no combos trigger.
        const at = { row: 0, col: 0 };
        dispatch({ type: 'BATTLE_INTENT', intent: { type: 'GRAB_OR_RELEASE', at } });
        dispatch({
          type: 'BATTLE_INTENT',
          intent: {
            type: 'MOVE_CURSOR',
            at: { row: 0, col: 1 },
            diagonalLock: false,
            phaseHover: false,
          },
        });
        driveNonInteractivePhases();
        turns += 1;
      }
      const end = getState();
      return { phase: end.phase, turns, hp: end.playerHp };
    },
  };
}
